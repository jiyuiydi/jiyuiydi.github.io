'use strict';
// Vague: what you see and hear, and the joystick menu for deciding what a letter is. The rules are in run.js.
// Everything unnamed is green on black, like an old terminal. Only what you have named has color.
Games.vague.start = (crowd, keep = () => { }, pay = then => then(), reward = () => { }) => {
  const W = 256, H = 224, S = 8, TOP = 16, REPEAT = 0.14, REVEAL = 1.6;
  const BACK = '#06100a', GREEN = '#58f080', MID = '#2f9a50', DIM = '#1c5a30', DARK = '#0f3018', GOLD = '#ffd23a';
  const { ROOM } = Vague.floor, WIDE = Vague.floor.W, DEEP = Vague.floor.H;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  let run = null, page = 'title', time = 0, since = 0;       // since: how long this page has been up
  let held = 0, rest = false, way = null;                    // the joystick, and whether it must be let go first
  let cursor = 0, menu = 0, reveal = null, short = 0;        // menu: how long the choice has been open. short: just told there isn't enough gold
  let effects = [], shown = new Map(), shake = 0, threw = 0;     // threw: how much longer to show that a * is gone

  let result = null, told = false, scores = null;            // of the run that just ended. told: whether the table has been seen
  const next = () => { scores = Scores.screen('vague', result, crowd); told = true; turn('scores'); };
  const turn = to => { page = to; since = 0; };
  const begin = () => pay(newPlay);
  function newPlay() {
    run = Vague.run(Math.floor(Math.random() * 2 ** 31)); effects = []; shown = new Map(); rest = true; menu = 0; reveal = null;
    run.events.length = 0;
    Sound.tone(220, 660, 0.2); turn('play');
  }

  // ---- what just happened ----
  const effect = (life, draw) => effects.push({ t: 0, life, draw });
  const over = p => [p.x * S, TOP + p.y * S];
  const rise = (text, at, color) => { const [x, y] = over(at); effect(0.8, (g, t) => Font.draw(g, text, x + 4, y - 3 - t * 9, color, 1, 0.5)); };
  const happened = {
    met() { rest = true; },
    hurt(e) { rest = true; shake = 0.2; rise('-' + e.hit, e, '#ff6a5a'); Sound.tone(180, 70, 0.18, 0.06); },
    strike(e) { const [x, y] = over(e); effect(0.12, g => { for (const [i, j] of [[0, 0], [6, 0], [0, 6], [6, 6]]) r(g, '#ffffff', x + i, y + j, 2, 2); }); Sound.tone(320, 160, 0.06); },
    beaten(e) { if (e.pay) rise('+' + e.pay, e, GOLD); Sound.tone(520, 1040, 0.16); crowd.victory(e.thing.gold > 2 ? 0.6 : 0.35); },
    gold(e) { rise('+' + e.worth, e, GOLD); Sound.tone(880, 1320, 0.09, 0.04); },
    floor() { rest = true; shown = new Map(); effects = []; Sound.tone(440, 110, 0.35); crowd.victory(0.35); },
    cry(e) { rise('WAAAH!', e, '#7ad0ff'); shake = 0.3; Sound.tone(700, 1100, 0.35, 0.05); },
    shout(e) { rest = true; rise('SIT DOWN!', e, '#ffffff'); Sound.tone(260, 200, 0.25, 0.06); },
    glow() { Sound.tone(300, 420, 0.15, 0.03); },
    toast(e) {
      const [x0, y0] = over(e), [x1, y1] = over(e.to);
      effect(0.18, (g, t) => { const k = t / 0.18, x = x0 + (x1 - x0) * k + 1, y = y0 + (y1 - y0) * k + 1; r(g, '#a8703a', x, y, 6, 6); r(g, '#f0c070', x + 1, y + 1, 4, 4); });
      Sound.tone(900, 300, 0.12);
    },
    object(e) { rest = true; rise('OBJECTION!', e, '#ffffff'); Sound.tone(500, 380, 0.25, 0.06); crowd.victory(0.35); },
    stride(e) { const [x, y] = over(e); effect(0.2, g => { r(g, '#ffffff', x - 3, y + 2, 2, 1); r(g, '#ffffff', x - 4, y + 5, 3, 1); }); Sound.tone(700, 900, 0.05, 0.03); },
    nope(e) { rest = true; Sound.tone(160, 120, 0.15, 0.05); },
    past(e) { rest = true; const [x, y] = over(e); if (e.what === 'WALL') { shake = 0.4; Sound.hiss(0.6, 0.06); effect(0.5, g => noise(g, x - 8, y - 8, 24, 24, 4, 0.5)); } else Sound.tone(300, 900, 0.35); crowd.victory(0.6); },
    block(e) { rise('BOING', e, '#ffffff'); Sound.tone(500, 700, 0.1); },
    paid(e) { rise('-' + e.cost, e, GOLD); Sound.tone(880, 440, 0.15, 0.04); },
    got() { rest = true; Sound.tone(440, 880, 0.15); },
    ate(e) { rise('+' + e.much, e, '#ff8a8a'); Sound.tone(500, 750, 0.15); },
    drank(e) { rest = true; const [x, y] = over(e), color = Vague.colors[e.color]; effect(0.5, (g, t) => { for (let n = 0; n < 8; n++) r(g, color, x + 3 + Math.cos(n * 0.785) * t * 40, y + 3 + Math.sin(n * 0.785) * t * 40, 2, 2); }); Sound.tone(300, 900, 0.3); },
    burp() { shake = 0.5; Sound.tone(120, 60, 0.6, 0.07); crowd.victory(0.35); },
    throw(e) {
      threw = 0.5;
      const [x0, y0] = over(e), [x1, y1] = over(e.to);
      effect(0.16, (g, t) => { const k = t / 0.16; picture(g, Vague.items['*'].find(it => it.name === 'SHURIKEN'), Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k), 1, t % 0.08 < 0.04); });
      Sound.tone(1200, 1700, 0.08, 0.04);
    },
    lit() { threw = 0.5; Sound.hiss(0.5, 0.04); },
    boom(e) {
      const [x, y] = over(e); shake = 0.5; Sound.hiss(0.7, 0.08); Sound.tone(110, 40, 0.5, 0.08); crowd.victory(0.35);
      effect(0.45, (g, t) => { for (let n = 0; n < 26; n++) { const a = n * 2.4, d = (6 + n % 5 * 4) * Math.min(1, t * 6), s = t < 0.25 ? 4 : 2; r(g, ['#ffffff', '#ffe04a', '#ff9a2a', '#ff5a2a'][n % 4], x + 4 + Math.cos(a) * d - s / 2, y + 4 + Math.sin(a) * d - s / 2, s, s); } });
    },
    muddle(e) { rest = true; const [x, y] = over(e); effect(0.6, g => noise(g, x - 8, y - 8, 24, 24, 4, 0.6)); Sound.tone(600, 200, 0.4, 0.05); },
    forgot() { effect(0.9, (g, t) => noise(g, 0, TOP, W, 192, 8, 0.8 * (1 - t / 0.9))); Sound.hiss(0.9, 0.05); crowd.victory(0.6); },
    poof(e) { const [x, y] = over(e); effect(0.3, g => noise(g, x, y, S, S, 2, 0.6)); Sound.tone(700, 300, 0.12); },
    pinch(e) { rest = true; rise('SO BIG!', e, '#ffffff'); Sound.tone(500, 800, 0.2); },
    honk(e) { rest = true; rise('HONK!', e, '#ffffff'); Sound.tone(330, 260, 0.2, 0.06); },
    thing() { rest = true; shake = 0.8; Sound.hiss(1.2, 0.06); Sound.tone(220, 1320, 0.6, 0.06); crowd.victory(0.6); },
    won() { keep('vague-manual', Object.fromEntries(Object.entries(run.wrote).map(([ch, it]) => [ch, it.name]))); reward('out', 50); crowd.victory(1); Sound.tone(440, 1760, 0.5); },
  };
  function react() {
    for (const e of run.events) if (happened[e.kind]) happened[e.kind](e);
    run.events.length = 0;
    if (run.over) {
      if (run.over === 'lost') { Sound.tone(300, 60, 0.7, 0.06); crowd.loss(run.escape ? 1 : 0.4 + run.floor * 0.1); }
      result = Scores.submit('vague', run.gold); told = false; turn(run.over === 'won' ? 'manual' : 'tale');
    }
  }

  // How close this is to going wrong. In the escape, it's how near the static is, or how few hearts are left, whichever is worse
  function worry() {
    if (page !== 'play' || run.over) return 0;
    if (run.escape) return 0.6 + 0.4 * Math.min(1, Math.max(0, 1 - run.hearts / run.most, 1 - (run.escape.front - run.escape.deep[run.hero.y][run.hero.x]) / 8));
    return run.hearts < 4 ? 0.6 - run.hearts * 0.1 : 0;
  }

  // ---- the joystick ----
  function steer(dt, pad) {
    if (!pad.x && !pad.y) { held = 0; rest = false; way = null; return null; }
    if (!pad.x || !pad.y) way = [pad.x, pad.y];              // leaning into a corner keeps the way it was going
    else if (!way && pad.most) way = pad.most === 'y' ? [0, pad.y] : [pad.x, 0];      // or starts the way it leans more
    if (rest || !way) return null;
    const first = held === 0;
    held += dt;
    if (first) return way;
    if (held > REPEAT) { held -= REPEAT; return way; }
    return null;
  }
  function choosing(dt, pad) {
    const { options } = run.choice;
    menu += dt; short = Math.max(0, short - dt);
    if (menu < 0.3) { cursor = 0; return; }                  // long enough that a step already on its way can't choose
    const to = Math.min(options.length - 1, Math.max(0, cursor + (pad.hit.down ? 1 : 0) - (pad.hit.up ? 1 : 0)));
    if (to !== cursor) { cursor = to; Sound.tone(660, 660, 0.04, 0.03); }
    if (pad.hit.action) pick();
  }
  const poor = () => { Sound.tone(160, 120, 0.15, 0.05); short = 0.5; };
  function pick() {
    if (!run.canPick(run.choice.options[cursor])) { poor(); return; }
    reveal = { t: 0, letter: run.choice.letter, thing: run.choice.options[cursor], list: run.choice.options, cursor };
    Sound.hiss(0.5, 0.04); Sound.tone(330, 990, 0.4, 0.04);
  }
  const menuTop = () => run.hero.y < 12 ? 94 : 20;           // on the half of the screen you are not in
  const many = () => (reveal ? reveal.list : run.choice.options).length;
  const row = n => menuTop() + 59 + n * (many() > 3 ? 11 : 13);                  // where each choice is

  const option = (x, y) => x > 28 && x < 228 ? run.choice.options.findIndex((_, i) => Math.abs(y - row(i) - 2) < 7) : -1;

  // ---- drawing ----
  function picture(g, thing, x, y, size = 1, ready = false) {
    (thing.pictures[ready ? 1 : 0] || thing.pictures[0]).split('/').forEach((line, j) => { for (let i = 0; i < 8; i++) if (line[i] !== '.') r(g, thing.colors[line[i]], x + i * size, y + j * size, size, size); });
  }
  const letter = (g, ch, x, y, color, size = 1) => Font.draw(g, ch, x + 4 * size, y + 2 * size - (size > 1 ? size / 2 : 0), color, size, 0.5);
  function noise(g, x, y, w, h, cell, cover) {
    for (let j = 0; j < h; j += cell) for (let i = 0; i < w; i += cell) if (Math.random() < cover) { const v = 40 + Math.random() * 190 | 0; r(g, `rgb(${v},${v},${v})`, x + i, y + j, cell, cell); }
  }
  function dungeon(g) {
    const { map, known, seen, stairs } = run;
    for (let y = 0; y < DEEP; y++) for (let x = 0; x < WIDE; x++) {
      if (!known[y][x]) continue;
      const px = x * S, py = TOP + y * S, now = seen[y][x], what = map[y][x], line = now ? MID : DIM;
      if (what === ROOM) { r(g, now ? DIM : DARK, px + 3, py + 4, 1, 1); continue; }
      const room = run.roomAt(x, y);
      if (what) { for (let j = 0; j < S; j += 2) for (let i = j / 2 % 2 * 2; i < S; i += 4) r(g, now ? DIM : DARK, px + i, py + j, 2, 2); if (room) { r(g, line, px, py, 2, 2); r(g, line, px + 6, py, 2, 2); r(g, line, px, py + 6, 2, 2); r(g, line, px + 6, py + 6, 2, 2); } continue; }
      if (!room) continue;
      const left = x < room.x, right = x === room.x + room.w, up = y < room.y, down = y === room.y + room.h, side = left || right;
      if (up || down) r(g, line, px + (left ? 3 : 0), py + 3, left || right ? 5 : 8, 2);
      if (side) r(g, line, px + 3, py + (up ? 3 : 0), 2, up || down ? 5 : 8);
    }
    if (known[stairs.y][stairs.x]) { const [x, y] = over(stairs); for (let i = 0; i < 4; i++) r(g, time % 1 < 0.5 ? GREEN : MID, x + i * 2, y + 1 + i * 2 - (i > 2 ? 1 : 0), 8 - i * 2, 1); }
  }
  const potion = Vague.items['!'].find(it => it.name === 'POTION'), flask = (g, x, y, color) => picture(g, { ...potion, colors: { ...potion.colors, p: color } }, x, y);
  function inTheWay(g, p, x, y) {
    r(g, BACK, x, y, S, S);
    if (p.by) picture(g, p.by, x, y);
    else if (p.what === 'PIT') { r(g, MID, x, y + 1, 8, 6); r(g, '#000000', x + 1, y + 2, 6, 5); r(g, DIM, x + 2, y + 2, 4, 1); }
    else if (p.what === 'RIVER') for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) r(g, j % 2 ? DIM : GREEN, x + (i * 2 + Math.floor(time * 5) + j) % 8, y + j * 2 + (i % 2), 1, 1);
    else { r(g, GREEN, x, y, 8, 8); r(g, MID, x, y + 7, 8, 1); for (const [i, j] of [[4, 0], [3, 1], [3, 2], [4, 3], [5, 4], [4, 5], [2, 3]]) r(g, '#000000', x + i, y + j, 1, 1); }
  }
  function spring(g, x, y) { r(g, '#3a78c0', x, y + 3, 8, 4); r(g, '#3a78c0', x + 1, y + 2, 6, 6); r(g, '#8ad0ff', x + 2 + Math.floor(time * 3) % 3, y + 4, 2, 1); r(g, '#8ad0ff', x + 3, y + Math.floor(time * 4) % 3, 1, 1); }
  function lying(g) {                                        // everything you can pick up, where you've seen it
    const seen = list => list.filter(p => run.known[p.y][p.x]).map(p => [p, ...over(p)]);
    for (const [p, x, y] of seen(run.gates)) inTheWay(g, p, x, y);
    for (const [p, x, y] of seen(run.gates.filter(p => !p.by).map(p => ({ ...p.from, letter: p.letter })))) { r(g, BACK, x, y, S, S); if (run.kind(p)) picture(g, run.kind(p), x, y); else letter(g, p.letter, x, y, GREEN); }
    for (const [p, x, y] of seen(run.springs)) spring(g, x, y);
    for (const [p, x, y] of seen(run.items)) {
      const it = run.kind(p);
      r(g, BACK, x, y, S, S);
      if (!it) letter(g, p.letter, x, y, run.seen[p.y][p.x] ? GREEN : MID); else if (it === potion) flask(g, x, y, Vague.colors[p.color]); else picture(g, it, x, y);
    }
    for (const bomb of run.bombs) for (const [, x, y] of seen(bomb.reach)) r(g, time % 0.3 < 0.15 ? '#ff5a2a' : '#8a3018', x + 3, y + 3, 2, 2);      // where not to stand
    for (const [p, x, y] of seen(run.bombs)) { r(g, BACK, x, y, S, S); picture(g, Vague.items['*'].find(it => it.name === 'EXPLOSIVES'), x, y, 1, time % 0.2 < 0.1); Font.draw(g, '' + p.fuse, x + 4, y + 2, '#ffffff', 1, 0.5); }
  }
  function theStatic(g) {
    if (!run.escape) return;
    for (let y = 0; y < DEEP; y++) for (let x = 0; x < WIDE; x++) if (run.lost(x, y)) { r(g, '#101014', x * S, TOP + y * S, S, S); noise(g, x * S, TOP + y * S, S, S, 4, 0.75); }
  }
  function glide(key, p, dt) {                               // things slide to their square instead of jumping there
    const at = shown.get(key) || { x: p.x, y: p.y }, k = Math.min(1, dt * 22);
    at.x += (p.x - at.x) * k; at.y += (p.y - at.y) * k;
    shown.set(key, at);
    return at;
  }
  let drawn = 0;
  function play(g) {
    const dt = Math.min(0.1, Math.max(0, time - drawn)); drawn = time;
    g.save();
    if (shake > 0) g.translate(Math.round(Math.sin(shake * 90) * 2), 0);
    dungeon(g); lying(g);
    const { thing } = run;
    if (thing && !thing.taken && run.known[thing.y][thing.x]) { const [x, y] = over(thing); r(g, BACK, x, y, S, S); Font.draw(g, 'M', x + 4, y + 2, ['#ffffff', GOLD, '#ff8ad0', '#7ad0ff'][Math.floor(time * 6) % 4], 1, 0.5); }
    theStatic(g);
    for (const foe of run.foes) {
      const at = glide(foe.id, foe, dt), it = run.kind(foe);
      if (!run.seen[foe.y][foe.x]) { shown.delete(foe.id); continue; }
      const [x, y] = over(at).map(Math.round);
      r(g, BACK, x, y, S, S);
      if (it) picture(g, it, x, y, 1, it.ready ? it.ready(foe) : !it.shows && time % 0.5 < 0.25); else letter(g, foe.letter, x, y, time % 0.6 < 0.4 ? '#d8ffe4' : GREEN);
    }
    const [hx, hy] = over(glide('hero', run.hero, dt)).map(Math.round);
    const self = run.names['@'];
    r(g, BACK, hx, hy, S, S); if (self && !(run.ghostly && time % 0.3 < 0.15)) picture(g, self, hx, hy); else Font.draw(g, '@', hx + 4, hy + 1, run.over === 'lost' ? DIM : run.ghostly && time % 0.3 < 0.15 ? '#8aa0d8' : run.strong ? '#ffb05a' : '#ffffff', 1, 0.5);
    for (const e of effects) e.draw(g, e.t);
    g.restore();
    run.lines.forEach((line, n) => Font.draw(g, line, 4, 2 + n * 7, n === run.lines.length - 1 ? GREEN : MID));
    r(g, DARK, 0, 209, W, 1);
    // Health is only a number, like in the old games, until you've decided what food is. After that it's hearts, even if you forget again
    if (!run.wrote.A) Font.draw(g, 'HITS: ' + run.hearts + '/' + run.most, 5, 214, run.hearts < 4 && time % 0.5 < 0.25 ? '#ffffff' : GREEN);
    else for (let n = 0; n < run.most; n++) {
      const x = 5 + n * 9, c = n < run.hearts ? (run.hearts < 4 && time % 0.5 < 0.25 ? '#ffffff' : '#ff5a5a') : DARK;
      r(g, c, x, 213, 3, 3); r(g, c, x + 4, 213, 3, 3); r(g, c, x, 215, 7, 2); r(g, c, x + 1, 217, 5, 1); r(g, c, x + 2, 218, 3, 1); r(g, c, x + 3, 219, 1, 1);
    }
    if (run.tool) { const it = run.holding(); if (it) picture(g, it, 116, 212); else letter(g, run.tool.letter, 116, 212, GREEN); Font.draw(g, '' + run.tool.left, 125, 214, run.tool.left < 3 ? '#ff6a5a' : GREEN); }
    if (run.pocket) flask(g, 131, 212, Vague.colors[run.pocket]);
    if (run.shield) { picture(g, Vague.letters.O.find(it => it.name === 'SHIELD'), 142, 212); Font.draw(g, '' + run.shield, 152, 214, GREEN); }
    if (run.stars && !run.named('*', 'GOLD')) { if (run.named('*', 'EXPLOSIVES')) { r(g, '#ffcf5a', 189, 214, 5, 5); } if (run.names['*']) picture(g, run.names['*'], 196, 212); else letter(g, '*', 196, 212, GREEN); Font.draw(g, '' + run.stars, 206, 214, GREEN); }
    if (threw > 0) { r(g, BACK, 206, 212, 9, 9); Font.draw(g, '' + run.stars, 206, 214 - Math.round(threw * 4), '#ffffff'); }
    if (!run.escape) Font.draw(g, 'FLOOR ' + run.floor, 157, 214, GREEN); else if (time % 0.4 < 0.25 && !reveal && !(run.choice && run.choice.letter === 'THING')) Font.draw(g, 'RUN! RUN!', 157, 214, '#ffffff'); Font.draw(g, 'GOLD ' + run.gold, W - 6, 214, GOLD, 1, 1);
  }
  function choice(g) {
    const { letter: what, options, picked, k } = reveal ? { letter: reveal.letter, options: reveal.list, picked: reveal.cursor, k: Math.min(1, reveal.t / REVEAL) } : { ...run.choice, picked: -1, k: 0 };
    const X = 28, Y = menuTop(), PW = 200, PH = 112;
    r(g, 'rgba(6,16,10,.7)', 0, TOP, W, 192);
    r(g, GREEN, X, Y, PW, PH); r(g, BACK, X + 1, Y + 1, PW - 2, PH - 2);
    const last = what === 'THING', ch = last ? 'M' : what, an = Vague.called(ch).slice(0, -ch.length), it = options[Math.max(0, picked)].name, name = (last ? 'THE ' + it : Vague.a(it)) + '.';     // the game wrote the manual, and has forgotten it
    if (k > 0.55) { Font.draw(g, 'OH, RIGHT.', X + 62, Y + 12, GREEN, 2); Font.draw(g, name, X + 62, Y + 28, '#ffffff', Font.width(name, 2) > PW - 70 ? 1 : 2); }
    else [["IT'S " + an, ch, '! UM,'], ['CHECK MANUAL,'], ['REMIND ME WHAT'], [an, ch, ' IS...']].forEach((line, n) => {
      let x = X + 62;                                        // only the letter itself is white
      line.forEach((part, i) => { Font.draw(g, part, x, Y + 5 + n * 12, i === 1 ? '#ffffff' : GREEN, 2); x += Font.width(part, 2) + 2; });
    });
    const bx = X + 10, by = Y + 8;
    r(g, k > 0.3 ? '#1c2440' : DARK, bx, by, 44, 44);
    if (k > 0.3) picture(g, options[picked], bx + 2, by + 2, 5, k > 0.78); else Font.draw(g, ch, bx + 22, by + 7, GREEN, 6, 0.5);
    if (k > 0 && k < 0.6) noise(g, bx, by, 44, 44, 4, k < 0.3 ? k / 0.3 : (0.6 - k) / 0.3);
    options.forEach((it, n) => {
      const y = row(n), on = reveal ? n === picked : n === cursor;
      if (reveal && !on) return;
      if (on) { r(g, DIM, X + 8, y - 3, PW - 16, 11); const nudge = reveal ? 0 : time % 0.6 < 0.3 ? 0 : 1; for (let i = 0; i < 4; i++) r(g, '#ffffff', X + 12 + nudge + i, y - 1 + i, 1, 7 - i * 2); }
      const can = reveal || run.canPick(it), red = on && short > 0 && short % 0.2 > 0.1;
      Font.draw(g, it.name, X + 22, y, !can ? MID : on ? '#ffffff' : GREEN);
      if (!last) Font.draw(g, it.price ? it.price : it.gold < 0 ? 'COSTS ' + -it.gold : it.gold ? 'PAYS ' + it.gold : 'FREE', X + PW - 14, y, red ? '#ffffff' : it.gold < 0 ? can ? '#ff8a5a' : '#8a4a3a' : GOLD, 1, 1);
    });
    if (k > 0.55 && options[picked].does) Font.wrap(options[picked].does, 130).forEach((line, n) => Font.draw(g, line, X + 62, Y + 42 + n * 7, GREEN));
    if (!reveal) {                                           // the stick and the yellow button, as they look on the cabinet
      const low = Y + (options.length > 3 ? 4 : 0);
      r(g, '#ff7a6a', X + 24, low + 99, 5, 5); r(g, '#b9b6c0', X + 26, low + 104, 1, 3); Font.draw(g, 'STICK TO MOVE', X + 34, low + 101, MID);
      r(g, '#ffcf5a', X + 112, low + 100, 7, 7); Font.draw(g, 'BUTTON TO PICK', X + 123, low + 101, MID); Font.draw(g, last ? 'YOU GOT OUT! AT LAST!' : 'GOLD ' + run.gold, X + PW - 14, last ? Y + 85 : Y + 46, GOLD, 1, 1);
    }
  }
  function press(g, text, y, color = GREEN) { if (time % 1 < 0.65) { const w = Font.width(text) + 12; r(g, '#ffcf5a', (W - w) / 2, y, 7, 7); Font.draw(g, text, (W - w) / 2 + 12, y + 1, color); } }
  const PHRASES = [['FIGHT AN', 'O'], ['EAT AN', 'A'], ['BE AN', '@'], ['COLLECT', '****'], ['SAVE THE', 'M'], ['TAKE THE', 'L'], ['GET', '▯']];      // only the symbols are white
  const ROUND = PHRASES.length * 2 + 6;                      // two seconds each, and then the high scores
  function title(g) {
    noise(g, 28, 40, 200, 56, 4, 0.10 + 0.05 * Math.sin(time * 2));
    Font.draw(g, 'VAGUE', W / 2, 48, GREEN, 8, 0.5);
    Font.draw(g, 'SEE MANUAL FOR DETAILS', W / 2, 104, MID, 1, 0.5);
    const [words, ch] = PHRASES[Math.floor(since % ROUND / 2)], k = since / 2 % 1, wide = Font.width(words, 3) + 12;
    const x = Math.round((W - wide - Font.width(ch, 3)) / 2);
    Font.draw(g, words, x, 138, GREEN, 3); Font.draw(g, ch, x + wide, ch === '▯' ? 135 : 138, '#ffffff', 3);
    if (k < 0.12 || k > 0.88) noise(g, 28, 128, 200, 36, 4, k < 0.12 ? 0.9 - k * 6 : 0.9 - (1 - k) * 6);      // it changes behind the static
    press(g, 'PRESS THE BUTTON', 190);
  }
  // What it says is what you said
  function manual(g) {
    const INK = '#20283a', PALE = '#8a7c68', wrote = Object.entries(run.wrote);
    r(g, '#c8bc9c', 20, 8, 220, 212); r(g, '#f4ecd8', 16, 4, 220, 212); r(g, '#e0d4b8', 16, 4, 3, 212);
    Font.draw(g, 'VAGUE: THE MANUAL', W / 2 - 2, 14, INK, 2, 0.5);
    if (since > 0.8) Font.draw(g, 'IT IS IN YOUR HANDWRITING.', W / 2 - 2, 30, PALE, 1, 0.5);
    wrote.forEach(([ch, it], n) => {                         // written in one at a time
      if (since < 1.4 + n * 0.25) return;
      const x = n % 2 ? 134 : 34, y = 43 + Math.floor(n / 2) * 17;
      Font.draw(g, ch, x + 5, y + 2, INK, 2, 0.5); r(g, INK, x + 16, y - 1, 12, 14); picture(g, it, x + 18, y + 2); Font.draw(g, it.name, x + 34, y + 4, INK);
    });
    const late = since - 1.8 - wrote.length * 0.25;
    if (late < 0) return;
    r(g, PALE, 34, 148, 184, 1);
    Font.draw(g, 'M', 39, 158, INK, 2, 0.5); Font.draw(g, 'THE THING OF GREAT IMPORTANCE.', 56, 158, INK);
    if (late > 0.9) Font.draw(g, 'SUPPOSED TO BE MEMORIES.', 56, 168, '#c03a4a');
    if (late > 1.6) press(g, 'CLOSE THE MANUAL', 194, INK);
  }
  const read = () => since > 3.4 + Object.keys(run.wrote).length * 0.25;
  function tale(g) {
    Font.draw(g, run.over === 'won' ? 'YOU GOT OUT!' : 'THE END', W / 2, 26, '#ffffff', 3, 0.5);
    let y = 66, left = since * 45;                           // told a letter at a time
    for (const line of run.tale()) {
      for (const part of Font.wrap(line, 206)) { if (left > 0) Font.draw(g, part.slice(0, Math.ceil(left)), 25, y, GREEN); left -= part.length; y += 10; }
      y += 5;
    }
    if (since > 0.8) press(g, 'HIGH SCORES', 196);
  }

  return {
    update(dt, pad) {
      time += dt; since += dt; shake = Math.max(0, shake - dt); threw = Math.max(0, threw - dt);
      for (const e of effects) e.t += dt;
      effects = effects.filter(e => e.t < e.life);
      crowd.tension(worry());
      if (page === 'title') { if (pad.hit.action) begin(); return; }
      if (page === 'manual') { if (pad.hit.action && read()) turn('tale'); return; }
      if (page === 'tale') { if (pad.hit.action && since > 0.8) next(); return; }
      if (page === 'scores') { scores.update(dt, pad); if (scores.done) turn('title'); return; }
      if (reveal) { reveal.t += dt; if (reveal.t >= REVEAL + (reveal.thing.does ? 1.8 : 0) || pad.hit.action && reveal.t > REVEAL) { reveal = null; menu = 0; run.choose(cursor); cursor = 0; rest = true; react(); } return; }
      if (run.choice) { choosing(dt, pad); return; }
      const go = steer(dt, pad);
      if (go) { if (run.move(...go)) react(); } else if (pad.hit.action) { if (!run.light()) run.wait(); react(); } else if (pad.hit.fire) { run.drink(); react(); }
    },
    point(x, y) {                                              // the mouse: on a choice, it's that one
      if (page !== 'play' || reveal || !run.choice) return true;
      const n = option(x, y);
      if (n < 0 || menu < 0.3) return false;
      cursor = n; return true;
    },
    tap(x, y) {
      if (page === 'title') begin(); else if (page === 'manual') { if (read()) turn('tale'); } else if (page === 'tale') { if (since > 0.8) next(); } else if (page === 'scores') scores.tap(); else if (run.choice && !reveal && menu >= 0.3) {
        const n = option(x, y);
        if (n >= 0) { cursor = n; pick(); }
      }
    },
    draw(g) {
      r(g, BACK, 0, 0, W, H);
      if (page === 'title') { if (since % ROUND < PHRASES.length * 2) title(g); else Scores.draw(g, 'vague', time); } else if (page === 'scores') scores.draw(g); else if (page === 'manual') manual(g); else if (page === 'tale') tale(g); else { play(g); if (run.choice || reveal) choice(g); }
    },
    leave: () => result && !told ? Scores.words(result) : '',
    playing: () => page !== 'title',
    state: () => ({ run, page }),                            // for testing
  };
};
