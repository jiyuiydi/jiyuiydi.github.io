'use strict';
// The cemetery's side of it. One stick steers every ghoul at once: light the lanterns, and then stop the pie that comes for them. The rules are in night.js.
Games['pie-guy'].start = (crowd, keep, pay, reward = () => { }) => {
  const W = 256, H = 224, T = 12, HALF = T / 2, X0 = (W - PieGuy.W * T) / 2, Y0 = 23, INK = '#08060f', GRASS = '#0c1420', PATH = '#1c2a4c', FENCE = '#7a86b8', GOLD = '#ffd840', PAPER = '#f4f1e4', ORANGE = '#f08020', GRAY = '#8a86a8';
  const { sprite, SMALL } = PieGuy, small = name => sprite(name, true), r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const say = (g, text, y, color = PAPER, size = 1) => Font.draw(g, text, W / 2, y, color, size, 0.5), px = x => X0 + (x + 0.5) * T, py = y => Y0 + (y + 0.5) * T;
  const boxed = (g, text, y, color, size = 1) => { const w = Font.width(text, size) + 12; r(g, INK, W / 2 - w / 2, y - 5, w, size * 5 + 10); r(g, color, W / 2 - w / 2, y - 5, w, 1); r(g, color, W / 2 - w / 2, y + size * 5 + 4, w, 1); say(g, text, y, color, size); };
  let page = 'title', since = 0, time = 0, score = 0, n = 1, night = null, ground = null, bits = [], crumbs = [], drop = 0, eyes = [], note = null, table = null, held = [], tally = [], steps = 0, hops = 0, next = null;      // next: the ghouls of the coming night, see PieGuy.rise(). drop: how long until he loses another crumb
  const turn = to => { page = to; since = 0; }, tune = (list, gap = 0.12, long = 0.15, volume = 0.04) => list.forEach((f, i) => setTimeout(() => Sound.tone(f, f, long, volume, 'square'), i * gap * 1000));
  const burst = (x, y, colors, many = 14) => { for (let i = 0; i < many; i++) { const a = i * 2.4; bits.push({ x: px(x), y: py(y), vx: Math.cos(a) * (20 + i * 5 % 45), vy: Math.sin(a) * (20 + i * 5 % 45) - 20, t: 0, color: colors[i % colors.length] }); } };
  const news = (text, color = PAPER) => { note = { text, color, t: 0 }; };

  // ---- what happens in the cemetery, as it's told ----
  const HEARD = {
    step() { steps++; Sound.tone(steps % 2 ? 110 : 98, 80, 0.05, 0.025); },
    candle(x, y) { score += 50; Sound.tone(600, 900, 0.12, 0.04); burst(x, y, [GOLD], 6); },
    lit(x, y) {
      score += 100; burst(x, y, [GOLD, ORANGE, '#ffffff']); tune([523, 659, 784], 0.07); crowd.victory(0.3);
      const left = night.lanterns.filter(l => !l.lit).length; news(left ? 'ONE MORE!' : 'WHAT IS THAT SMELL?', GOLD); if (!left) crowd.tension(0.4);
    },
    comes(x, y) { news('HERE COMES PIE-GUY!', ORANGE); burst(x, y, [ORANGE, '#f0c070', '#ffffff'], 16); tune([196, 185, 175, 165], 0.13, 0.16, 0.05); crowd.tension(night.taken ? 0.8 : 0.6); },
    hop() {                                          // a thin aluminum dish, and then the loose slice in it. a pumpkin only thumps
      hops++; if (night.pie.mode !== 'pie') { Sound.tone(150, 65, 0.09, 0.05, 'triangle'); return; }
      const up = hops % 2 ? 1 : 1.09; Sound.hiss(0.03, 0.025); for (const [f, long, loud] of [[1870, 0.09, 0.016], [2930, 0.07, 0.012], [4410, 0.05, 0.009]]) Sound.tone(f * up, f * up * 0.97, long, loud, 'triangle');
      setTimeout(() => Sound.tone(2350 * up, 2200 * up, 0.035, 0.012, 'triangle'), 75);
    },
    rattle() { for (let i = 0; i < 4; i++) setTimeout(() => Sound.tone(1500, 1300, 0.03, 0.025), i * 90); },
    slice() { Sound.tone(300, 1200, 0.12, 0.05); },
    whole() { Sound.tone(500, 760, 0.07, 0.035); },      // squelch
    poof(x, y) { burst(x, y, ['#ffffff', '#b4bcd8', '#8fe8ff']); eyes.push({ x: px(x), y: py(y), t: 0 }); Sound.hiss(0.2, 0.05); Sound.tone(500, 90, 0.35, 0.05); crowd.loss(0.25); },
    fire(x, y) { news('THE PUMPKIN IS ON HIS SIDE. RUN!', '#ff5a40'); burst(x, y, ['#ff5a40', GOLD, ORANGE], 24); Sound.hiss(0.8, 0.07); Sound.tone(80, 320, 0.7, 0.06); crowd.tension(1); },
    down() { news('HE PUT THE PUMPKIN DOWN TO FIGHT!', ORANGE); Sound.tone(130, 60, 0.12, 0.06, 'triangle'); setTimeout(() => { for (const f of [1870, 2930]) Sound.tone(f, f * 0.97, 0.08, 0.016, 'triangle'); }, 120); },
    up() { Sound.tone(90, 170, 0.12, 0.05, 'triangle'); },
    out(x, y) { news('HE IS OUT OF FIRE. CATCH HIM!', '#8fe8ff'); burst(x, y, [GRAY, '#5a5670'], 10); Sound.hiss(0.6, 0.05); },
    safe() { news('ONE PUMPKIN IS GONE.', GRAY); tune([330, 294, 262], 0.12); crowd.loss(0.5); crowd.tension(0.5); },
    won(x, y) { for (const [i, wait] of [280, 480, 600, 680].entries()) setTimeout(() => { for (const f of [1870, 2930]) Sound.tone(f * (1 + i * 0.04), f, 0.09, 0.02 - i * 0.004, 'triangle'); }, wait);      // the dish lands, and rattles until it lies still
      burst(x, y, [ORANGE, '#f0c070', '#f2f6fc'], 26); Sound.tone(700, 120, 0.25, 0.06); setTimeout(() => tune([523, 523, 659, 784, 659, 784, 1047], 0.1), 1000); crowd.tension(0); crowd.victory(night.taken ? 0.7 : 0.9); },
    lost() { crowd.tension(0); crowd.loss(1); tune([392, 349, 311, 262, 196], 0.17, 0.22); },
  };
  function dusk() {                                  // the next night
    night = PieGuy.night(n, (what, x, y) => HEARD[what] && HEARD[what](x, y), next.crew, next.risen); ground = null; bits = []; crumbs = []; eyes = []; held = []; note = null; turn('ready'); tune([262, 330, 392, 330, 262], 0.13);
  }
  const begin = () => pay(() => { score = 0; n = 1; next = { crew: PieGuy.CREW, risen: 0 }; dusk(); });
  function tallied() {                               // what tonight was worth
    const saved = night.lanterns.length - night.taken; tally = [['PIE', 500 * n], [saved + (saved > 1 ? ' PUMPKINS' : ' PUMPKIN'), saved * 300], [night.ghouls.length + (night.ghouls.length > 1 ? ' GHOULS' : ' GHOUL'), night.ghouls.length * 50]];
    for (const [, points] of tally) score += points;
    next = PieGuy.rise(night.ghouls.map(g => g.kind));
  }
  function done() { table = Scores.screen('pie-guy', Scores.submit('pie-guy', score), crowd); turn('scores'); }

  // Which way: the one pushed last, of those that are held
  function push(pad) {
    const now = [pad.x > 0, pad.y > 0, pad.x < 0, pad.y < 0]; let fresh = false;
    now.forEach((on, d) => { if (on && !held.includes(d)) { held.push(d); fresh = true; } }); held = held.filter(d => now[d]);
    return [held.length ? held[held.length - 1] : -1, fresh];
  }
  const CRUMB = 12, some = (a, b) => a + Math.random() * (b - a);      // CRUMB: how many seconds one can be seen
  function crumble(dt) {                             // he leaves a trail, whatever he is just then, but not a neat one
    for (const c of crumbs) c.t += dt; crumbs = crumbs.filter(c => c.t < CRUMB);
    const { pie } = night; if (pie.mode === 'away' || pie.k === 1 || (drop -= dt) > 0) return;
    const [x, y] = night.pieSpot(); drop = some(0.05, 0.19);
    crumbs.push({ x: px(x) + some(-3, 3), y: py(y) + some(0, 5), t: some(0, 3), size: Math.random() < 0.3 ? 2 : 1, color: ['#f0c070', '#c88838', '#f07818'][Math.floor(some(0, 3))] });
  }
  function update(dt, pad) {
    const go = pad.hit.action || pad.hit.fire; time += dt; since += dt;
    if (note && (note.t += dt) > 2.4) note = null;
    for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 90 * dt; } bits = bits.filter(b => b.t < 0.7);
    for (const e of eyes) e.t += dt; eyes = eyes.filter(e => e.t < 2.2);
    if (page === 'title') { if (since > 0.4 && go) begin(); }
    else if (page === 'ready') { if (since > (next.risen ? 2.2 : 1.8) || since > 0.4 && (go || pad.x || pad.y)) turn('night'); }
    else if (page === 'night') {
      night.update(dt, ...push(pad)); crumble(dt);
      if (night.over) { if (night.over === 'won') { tallied(); reward('night', 10, n); } turn('over'); }
    }
    else if (page === 'over') { if (since > 1) turn(night.over); }      // a moment to see who got whom, before it's said
    else if (page === 'won') { if (since > 5 || since > 2 && go) { n++; dusk(); } }
    else if (page === 'lost') { if (since > 4 || since > 1.5 && go) done(); }
    else if (page === 'scores') { table.update(dt, pad); if (table.done) turn('title'); }
  }

  // ---- drawing ----
  function paint() {                                 // what never moves tonight
    const c = makeCanvas(W, H), g = c.getContext('2d'), { W: C, H: R, GATE, TUNNEL } = PieGuy;
    r(g, INK, 0, 0, W, H); r(g, GRASS, X0, Y0, C * T, R * T);
    for (let i = 0; i < 90; i++) r(g, '#14202e', X0 + i * 53 % (C * T - 3), Y0 + i * 37 % (R * T), 2, 1);
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (night.wall[y * C + x]) { r(g, PATH, X0 + x * T, Y0 + y * T, T, T); r(g, GRASS, X0 + x * T + 1, Y0 + y * T + 1, T - 2, T - 2); }      // thin lines that would rather not be called a maze
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const what = night.wall[y * C + x]; if (what) g.drawImage(small(what), X0 + x * T, Y0 + y * T); }
    const post = (x, y) => { r(g, FENCE, x, y, 1, 6); r(g, '#4a5488', x + 1, y + 1, 1, 5); };
    for (let x = X0 - 2; x < X0 + C * T; x += 4) { if (Math.abs(x + 2 - px(GATE)) > 10) { post(x, Y0 - 7); post(x, Y0 + R * T + 1); } }
    for (const y of [Y0 - 5, Y0 + R * T + 3]) r(g, FENCE, X0 - 3, y, C * T + 6, 1);
    for (const x of [X0 - 4, X0 + C * T + 2]) for (let y = Y0 - 6; y < Y0 + R * T + 6; y++) if (Math.abs(y - py(TUNNEL)) > 7) r(g, (y >> 2) % 2 ? FENCE : '#4a5488', x, y, 2, 1);
    for (const [column, row] of PieGuy.GATES) {       // one at the top, and one at the bottom
      const down = row > 0, x = px(column), y = down ? Y0 + R * T : Y0 - 9; r(g, GRASS, x - 7, y, 14, 9);
      for (const s of [-1, 1]) { const u = x + s * 10, v = down ? y - 1 : y - 3; r(g, '#c9601c', u - 3, v, 6, down ? 10 : 12); r(g, '#7a3a10', u - 3, v + 4, 6, 1); r(g, ORANGE, u - 2, v - 4, 4, 4); r(g, INK, u - 1, v - 3, 1, 1); r(g, INK, u + 1, v - 3, 1, 1); }
    }
    g.globalAlpha = PieGuy.DIM; r(g, INK, 0, 0, W, H); g.globalAlpha = 1;
    return c;
  }
  const near = (g, x, y, q, color) => { g.fillStyle = color; for (let j = -q; j <= q; j++) { const k = Math.round(Math.sqrt(q * q - j * j)); g.fillRect(Math.round(x) - k, Math.round(y) + j, k * 2, 1); } };
  function field(g) {
    if (!ground) ground = paint(); g.drawImage(ground, 0, 0);
    for (const c of crumbs) { g.globalAlpha = Math.min(0.85, (CRUMB - c.t) / 5); r(g, c.color, c.x, c.y, c.size, 1); } g.globalAlpha = 1;
    const { pie } = night, flick = Math.sin(time * 13) > 0.3 ? 1 : 0, all = [];
    for (const l of night.lanterns) if (!l.gone) { if (l.lit) near(g, px(l.x), py(l.y), 11 + flick, 'rgba(255,200,60,.16)'); all.push([l.y, () => { g.drawImage(small(l.lit ? 'lit' : 'unlit'), px(l.x) - HALF, py(l.y) - HALF); }]); }
    for (const c of night.candles) if (!c.used && !c.held) all.push([c.y, () => { near(g, px(c.x), py(c.y), 7 + flick, 'rgba(255,216,64,.2)'); g.drawImage(small('candle'), px(c.x) - HALF, py(c.y) - HALF); }]);
    if (night.loose) { const { x, y } = night.loose; all.push([y, () => { r(g, 'rgba(0,0,0,.4)', px(x) - 4, py(y) + 5, 9, 2); g.drawImage(small('pumpkin'), Math.round(px(x)) - HALF, Math.round(py(y)) - HALF); }]); }
    for (const h of night.ghouls) {
      const [x, y] = night.spot(h), hop = night.walk < 1 && (h.x !== h.fx || h.y !== h.fy) ? Math.sin(night.walk * Math.PI) * 2 : 0;
      all.push([y, () => {
        for (const over of y === PieGuy.TUNNEL ? [0, x < 0 ? PieGuy.W : x > PieGuy.W - 1 ? -PieGuy.W : 0] : [0]) {      // through the tunnel, it's on both sides for a moment
          const u = Math.round(px(x + over)) - HALF, v = Math.round(py(y) - HALF - hop); const up = h.risen && page === 'ready' ? Math.min(T, Math.floor(Math.max(0, since - 0.3) * T)) : T;      // out of the ground
          if (up) g.drawImage(small(h.kind), 0, 0, T, up, u, v + T - up, T, up); if (up < T) for (let i = 0; i < 4; i++) r(g, i % 2 ? '#7a4a28' : '#4a2a16', u + 1 + i * 3, v + T - 3 - (Math.floor(time * 12) + i) % 3, 2, 2);
          if (h.candle) { near(g, u + 10, v + 3, 5 + flick, 'rgba(255,216,64,.22)'); g.drawImage(small('candle'), 3, 2, 5, 8, u + 8, v, 5, 8); }
          if (h.full) { r(g, '#f07818', u + 4, v + 6, 4, 2); r(g, '#f0c070', u + 3, v + 8, 2, 1); }
        }
      }]);
    }
    if (pie.mode !== 'away' && night.over !== 'won') {
      const [x, y] = night.pieSpot(), up = pie.k < 1 ? Math.sin(pie.k * Math.PI) : 0, s = pie.slice;
      all.push([y + 0.1, () => {
        if (pie.mode === 'fire') { near(g, px(x), py(y), 16 + flick * 2, 'rgba(255,90,40,.2)'); PieGuy.burning(g, px(x), py(y) - up * 2, time, pie.left < 0.7 && time % 0.24 < 0.12 ? 0.1 : 1, SMALL); }
        else if (pie.mode === 'heavy') { r(g, 'rgba(0,0,0,.4)', px(x) - 4, py(y) + 5, 9, 2); g.drawImage(small('pumpkin'), Math.round(px(x)) - HALF, Math.round(py(y) - HALF - up * 2)); if (time % 0.5 < 0.25) r(g, '#8fe8ff', px(x) + 5, py(y) - 6, 1, 2); }
        else PieGuy.pie(g, px(x), py(y), { size: SMALL, dir: pie.dir, hop: up * 3, lift: s ? (s.doing === 'rattle' ? Math.floor(time * 24) % 2 * 2 : s.doing === 'rest' ? Math.floor(time * 12) % 2 : 0) : pie.k < 1 ? Math.max(0, Math.sin((pie.k - 0.15) * Math.PI * 1.15)) * 4.5 : 0, out: s ? s.far * T : 0, whole: s && s.doing === 'reform' ? Math.min(1, 0.1 + s.t / night.REFORM * 0.9) : 1 });
      }]);
    }
    if (night.over === 'won') {                      // next to whoever ate him, on the side where he was
      const [x, y] = night.pieSpot(), [a, b] = night.spot(night.ghouls.find(h => h.full)), far = Math.hypot(x - a, y - b), k = far < 0.05 ? 0 : Math.max(1, 0.75 / far), t = page === 'over' ? since : 9, up = t < 0.28 ? Math.sin(t / 0.28 * Math.PI) * 9 : t < 0.48 ? Math.sin((t - 0.28) / 0.2 * Math.PI) * 3 : 0;
      const u = a + (x - a) * k, v = k ? b + (y - b) * k : b + 0.75; all.push([v, () => PieGuy.dish(g, px(u), py(v) + 2 - up, SMALL)]);
    }
    all.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());
    for (const e of eyes) { const y = e.y - e.t * 16, x = e.x + Math.sin(e.t * 4) * 4; if (e.t > 1.6 && time % 0.1 < 0.05) continue; for (const s of [-1, 1]) { r(g, '#ffffff', x + s * 3 - 1, y - 2, 3, 4); r(g, '#22305a', x + s * 3, y - 2, 1, 2); } }      // only their eyes are left, on the way home
    for (const b of bits) r(g, b.color, b.x, b.y, b.t < 0.4 ? 2 : 1, b.t < 0.4 ? 2 : 1);
    r(g, INK, 0, 0, X0 - 5, H); r(g, INK, W - X0 + 5, 0, X0 - 5, H);
    Font.draw(g, 'NIGHT ' + n, 8, 6, GOLD); Font.draw(g, '' + score, W - 8, 6, PAPER, 1, 1);
    for (let i = 0; i < PieGuy.CREW.length; i++) { const on = i < night.ghouls.length; r(g, on ? PAPER : '#2a2840', 150 + i * 9, 5, 6, 7); r(g, INK, 151 + i * 9, 7, 1, 2); r(g, INK, 154 + i * 9, 7, 1, 2); if (on) { r(g, INK, 151 + i * 9, 11, 1, 1); r(g, INK, 154 + i * 9, 11, 1, 1); } }
    if (pie.mode === 'fire') { r(g, '#3a1420', X0, H - 5, PieGuy.W * T, 3); r(g, pie.left < 0.7 && time % 0.2 < 0.1 ? PAPER : '#ff5a40', X0, H - 5, PieGuy.W * T * pie.left / PieGuy.FIRE, 3); }
  }
  function title(g) {
    r(g, INK, 0, 0, W, H); for (let i = 0; i < 40; i++) r(g, i % 3 ? '#3a3858' : '#8a86a8', i * 83 % W, i * 47 % 120, 1, 1);
    say(g, 'PIE-GUY', 17, '#7a3a10', 6); say(g, 'PIE-GUY', 14, ORANGE, 6); say(g, 'HE WAS A PUMPKIN ONCE.', 53, GOLD);
    const at = (time * 42) % 380 - 60, step = time * 4 % 1, up = Math.sin(step * Math.PI);      // he's after them, and then they're after him
    r(g, PATH, 0, 95, W, 1); r(g, PATH, 0, 65, W, 1);
    const back = Math.floor((time * 42) / 380) % 2;
    if (!back) { for (const [i, kind] of ['ghost', 'zombie', 'mummy'].entries()) g.drawImage(sprite(kind), Math.round(at + 40 + i * 20), 75 - Math.round(up * 2)); PieGuy.burning(g, at, 84 - up * 3, time, 1); }
    else { PieGuy.pie(g, W - at, 84, { dir: 2, hop: up * 4, lift: up * 6 }); for (const [i, kind] of ['ghost', 'zombie', 'mummy'].entries()) g.drawImage(sprite(kind), Math.round(W - at + 24 + i * 20), 75 - Math.round(up * 2)); }
    [['candle', 'TAKE THE CANDLES TO THE LANTERNS.'], ['pie', 'HE WILL COME TO SAVE THEM. GET HIM!'], ['slice', 'NOT FROM THE FRONT, THOUGH.']].forEach(([what, text], i) => {
      const y = 104 + i * 17; if (what === 'candle') g.drawImage(sprite('candle'), 30, y - 6); else PieGuy.pie(g, 38, y + 2, { dir: 0, lift: what === 'pie' ? 5 : 0, out: what === 'slice' ? 9 : 0 }); Font.draw(g, text, 62, y, PAPER);
    });
    if (since > 0.4 && time % 1 < 0.7) say(g, Input.touch ? 'TAP TO START' : 'PRESS ' + Input.name('action') + ' TO START', 201, GOLD);
    say(g, 'EVERY GHOUL GOES WHERE YOU GO: ' + (Input.touch ? 'THE STICK' : Input.ways), 213, GRAY);
  }
  function draw(g) {
    if (page === 'title') { title(g); return; }
    if (page === 'scores') { table.draw(g); return; }
    field(g);
    if (page === 'ready') { boxed(g, 'NIGHT ' + n, 96, GOLD, 3); boxed(g, next.risen ? next.risen + (next.risen > 1 ? ' GHOULS RISE' : ' GHOUL RISES') + ' AGAIN' : 'LIGHT THE LANTERNS', 124, next.risen ? '#8fe8ff' : PAPER); }
    else if (page === 'won') {
      r(g, INK, 58, 64, 140, 92); r(g, ORANGE, 58, 64, 140, 1); r(g, ORANGE, 58, 155, 140, 1);
      say(g, night.eaten === 'heavy' ? 'PUMPKIN SAVED!' : 'DELICIOUS!', 72, ORANGE, 2);
      tally.forEach(([what, points], i) => { if (since > 0.6 + i * 0.35) { Font.draw(g, what, 72, 94 + i * 13, PAPER); Font.draw(g, '' + points, 184, 94 + i * 13, GOLD, 1, 1); } });
      if (since > 1.7) say(g, next.risen ? next.risen + (next.risen > 1 ? ' GHOULS' : ' GHOUL') + ' WILL RISE AGAIN.' : 'NOBODY WAS LOST. PERFECT!', 140, next.risen ? '#8fe8ff' : GOLD);
    } else if (page === 'lost') { boxed(g, night.ghouls.length ? 'THE PUMPKINS ARE SAFE' : 'OUT OF GHOULS', 90, '#ff5a40', 2); boxed(g, night.ghouls.length ? 'FROM YOU.' : 'WHO IS HAUNTING THIS PLACE NOW?', 114, PAPER); }
    else if (note) say(g, note.text, 213, note.color);
  }
  const press = { x: 0, y: 0, hit: { action: true } };
  return {
    update, draw,
    playing: () => page !== 'title',
    leave() { if (page === 'title' || page === 'scores' || !score) return ''; return Scores.words(Scores.submit('pie-guy', score)); },
    tap(x, y) { if (page === 'scores') table.tap(); else if (page !== 'night') update(0, press); },
    get words() { return { action: page === 'title' ? 'START' : '' }; },
  };
};
