'use strict';
// Manga Man: the select screen, and which emotions he has taken in so far. The levels run on stage.js.
// He is a blank page sent to conquer his emotions. Each one he beats, he gains.
Games['manga-man'].start = (crowd, keep, pay = then => then(), reward = () => { }) => {
  const W = 256, H = 224, { felt, reached } = Games['manga-man'], { INK, PAPER, Hero } = Manga, LEVELS = { ANGER: Manga.Anger }, SHAME = 25;      // a loss is only worth the crowd's while if he lasted this many seconds
  for (const name in felt) delete felt[name]; Object.assign(felt, Save.read('manga-man'));      // this one's, not whoever played last
  const EMOTIONS = ['ANGER', null, null, null, null, null, null, null];   // null: not chosen yet
  let screen = null, points = 0;                // points: in the level being played

  // ---- select: a 3 x 3 page of panels with Manga Man in the middle ----
  function select() {
    const CW = 72, CH = 52, GAP = 6, LEFT = (W - CW * 3 - GAP * 2) / 2, TOP = 28;
    let cursor = 0, time = 0, shake = 0, idle = 0;
    const emotion = cell => EMOTIONS[cell > 4 ? cell - 1 : cell], box = cell => [LEFT + cell % 3 * (CW + GAP), TOP + Math.floor(cell / 3) * (CH + GAP)];
    function choose() {
      if (cursor !== 4 && emotion(cursor)) { const next = LEVELS[emotion(cursor)]; pay(() => { Sound.tone(440, 1320, 0.25); screen = level(next); }); } else { shake = 0.25; Sound.tone(110, 80, 0.15); }
    }
    return {
      update(dt, pad) {
        time += dt; shake = Math.max(0, shake - dt); idle += dt;
        if (pad.x || pad.y || pad.action || pad.fire) { const woke = idle > 10; idle = 0; if (woke) return; }
        const x = cursor % 3 + (pad.hit.right ? 1 : 0) - (pad.hit.left ? 1 : 0), y = Math.floor(cursor / 3) + (pad.hit.down ? 1 : 0) - (pad.hit.up ? 1 : 0);
        const next = Math.min(2, Math.max(0, x)) + Math.min(2, Math.max(0, y)) * 3;
        if (next !== cursor) { cursor = next; Sound.tone(660, 660, 0.04, 0.03); }
        if (pad.hit.action) choose();
      },
      point(px, py) {                                // the mouse: that panel
        if (idle > 10) return true;
        const c = [0, 1, 2, 3, 4, 5, 6, 7, 8].find(c => { const [x, y] = box(c); return px >= x && px < x + CW && py >= y && py < y + CH; });
        if (c === undefined) return false;
        cursor = c; return true;
      },
      tap(px, py) {
        if (idle > 10) { idle = 0; return; }
        idle = 0;
        for (let c = 0; c < 9; c++) { const [x, y] = box(c); if (px >= x && px < x + CW && py >= y && py < y + CH) { cursor = c; choose(); return; } }
      },
      draw(g) {
        if (idle > 10 && idle % 18 > 10) { Scores.draw(g, 'manga-man', time); return; }
        g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
        Font.draw(g, 'SELECT AN EMOTION', W / 2, 10, INK, 2, 0.5);
        for (let c = 0; c < 9; c++) {
          const [x, y] = box(c), here = c === cursor, off = here && shake > 0 ? Math.round(Math.sin(shake * 70) * 2) : 0;
          g.fillStyle = INK; g.fillRect(x + off, y, CW, CH);
          g.fillStyle = c === 4 ? '#cfe2f2' : emotion(c) ? '#e0483c' : '#a9a69c'; g.fillRect(x + off + 2, y + 2, CW - 4, CH - 4);
          if (c === 4) Hero.draw(g, x + CW / 2 + off, y + CH - 4, 1, 'stand', felt, 2);
          else if (emotion(c)) angry(g, x + CW / 2 + off, y + CH / 2);
          else Font.draw(g, '?', x + CW / 2 + off, y + 16, '#7d7a72', 4, 0.5);
          if (emotion(c) && felt[emotion(c).toLowerCase()]) { g.fillStyle = INK; g.fillRect(x + CW - 25, y + CH - 11, 23, 9); Font.draw(g, 'FELT', x + CW - 22, y + CH - 9, PAPER); }
          if (here && time % 0.5 < 0.33) { g.fillStyle = '#ffb400'; for (const [fx, fy, fw, fh] of [[-3, -3, CW + 6, 3], [-3, CH, CW + 6, 3], [-3, 0, 3, CH], [CW, 0, 3, CH]]) g.fillRect(x + fx + off, y + fy, fw, fh); }
        }
        Font.draw(g, cursor === 4 ? 'MANGA MAN' : emotion(cursor) || '???', W / 2, 207, INK, 2, 0.5);
      },
    };
  }
  function angry(g, x, y) {
    g.fillStyle = INK;
    for (let i = 0; i < 14; i++) { g.fillRect(x - 20 + i, y - 14 + (i >> 1), 1, 5); g.fillRect(x + 19 - i, y - 14 + (i >> 1), 1, 5); }
    g.fillStyle = PAPER; g.fillRect(x - 17, y - 5, 10, 6); g.fillRect(x + 7, y - 5, 10, 6); g.fillRect(x - 12, y + 8, 24, 8);
    g.fillStyle = INK; g.fillRect(x - 11, y - 4, 3, 4); g.fillRect(x + 8, y - 4, 3, 4); g.fillRect(x - 12, y + 11, 24, 1);
    for (let i = -8; i <= 8; i += 4) g.fillRect(x + i, y + 8, 1, 8);
  }

  function level(def) {
    const stage = Manga.Stage(def, felt, reached[def.name] || 0), thrill = def.thrill;
    let was = null, lasted = 0, played = 0, safe = 0;       // lasted: since the last loss. safe: the points at the last checkpoint
    const cleared = new Set(), who = f => f.kind + f.home.cx + ',' + f.home.feet;      // the same one coming back isn't worth anything
    let counted = new Set(), banked = new Set();             // what has given points already. banked: by the last checkpoint
    points = 0;
    const FOE = 100, SECTION = 500, FEAT = 500, WIN = 3000, CLOCK = 3000;       // CLOCK runs down by 10 a second, and what's left is yours
    // What a crowd would notice, by comparing the stage with how it was one update ago
    function watch() {
      const s = stage.state, alive = new Map(s.foes.filter(f => !(f.gone > 0)).map(f => [f.id, f])), boss = s.foes.find(f => f.kind === 'boss');
      const now = { alive, check: s.check, phase: s.phase, boss: boss ? boss.hp : 0, fight: s.locked && s.phase === 'play' }, feat = stage.feat();
      crowd.tension(now.fight ? 0.55 + 0.45 * (1 - Math.min(boss ? boss.hp / 6 : 1, s.hero.hp / 10)) : 0);      // the boss is on! and the closer either one is to losing, the worse it gets
      if (was && was.phase === 'play') {
        let power = 0;
        for (const [id, f] of was.alive) if (!alive.has(id)) {
          power = Math.max(power, thrill[f.kind] || 0);
          if (thrill[f.kind] && f.kind !== 'boss' && !counted.has(who(f))) { counted.add(who(f)); points += FOE; }
        }
        if (now.check > was.check) { power = Math.max(power, thrill.check); points += SECTION * (now.check - was.check); safe = points; banked = new Set(counted); }
        if (now.boss < was.boss) power = Math.max(power, thrill.boss);
        if (feat >= 0 && !cleared.has(feat)) { cleared.add(feat); power = Math.max(power, thrill.feat); }
        if (feat >= 0 && !counted.has(feat)) { counted.add(feat); points += FEAT; }
        if (s.phase === 'won') { power = thrill.win; points += WIN + Math.max(0, CLOCK - Math.floor(played) * 10); }
        if (s.phase === 'lost') {                  // back to the checkpoint, and so are the points
          if (lasted >= SHAME) crowd.loss(was.fight ? 0.9 : 0.6);
          lasted = 0; points = safe; counted = new Set(banked);
        }
        if (power && s.phase !== 'lost') crowd.victory(power);
      }
      was = now;
    }
    return {
      playing: true,
      update(dt, pad) {
        stage.update(dt, pad);
        lasted += dt; played += dt;
        watch();
        reached[def.name] = stage.check;
        if (stage.result === 'won') { felt[def.name] = true; Save.write('manga-man', { ...felt }); reward(def.name, 40); reached[def.name] = 0; const page = Scores.screen('manga-man', Scores.submit('manga-man', points), crowd); points = 0; screen = { ...page, update(dt, pad) { page.update(dt, pad); if (page.done) screen = select(); } }; }
      },
      draw(g) { stage.draw(g); Font.draw(g, '' + points, W / 2, 7, INK, 1, 0.5); },
    };
  }

  screen = select();
  return { update: (dt, pad) => screen.update(dt, pad), draw: g => screen.draw(g), tap: (x, y) => screen.tap && screen.tap(x, y), point: (x, y) => screen.point ? screen.point(x, y) : true,
    leave: () => points ? Scores.words(Scores.submit('manga-man', points)) : '',      // giving up still counts
    playing: () => !!screen.playing,
    state: () => ({ points }),                     // for testing
  };
};
