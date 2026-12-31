'use strict';
// Manga Boy: the select screen, and which emotions he has taken in so far. The levels run on stage.js.
// He is a blank page sent to conquer his emotions. Each one he beats, he gains.
Games['manga-man'].start = (crowd, keep, pay = then => then(), reward = () => { }) => {
  const W = 256, H = 224, { felt, reached } = Games['manga-man'], { INK, PAPER, Hero } = Manga, LEVELS = { ANGER: Manga.Anger, FEAR: Manga.Fear, JOY: Manga.Joy, SADNESS: Manga.Sadness }, FACES = faces(), SHAME = 25;      // a loss is only worth the crowd's while if he lasted this many seconds
  for (const name in felt) delete felt[name]; Object.assign(felt, Save.read('manga-man'));      // this one's, not whoever played last
  // The wheel of emotions, going around the page, so each one's opposite is straight across from it: panel 8 - n. One without a level is still to come
  const EMOTIONS = ['ANGER', 'ANTICIPATION', 'JOY', 'DISGUST', null, 'TRUST', 'SADNESS', 'SURPRISE', 'FEAR'], ACROSS = 8;
  const COLOR = { ANGER: '#e0483c', ANTICIPATION: '#f09a48', JOY: '#f6cf4a', TRUST: '#7cc47a', FEAR: '#8a6ad0', SURPRISE: '#4fb8c0', SADNESS: '#5a86d0', DISGUST: '#a0a848' };
  let screen = null, points = 0;                // points: in the level being played

  // ---- select: a 3 x 3 page of panels with Manga Boy in the middle ----
  function select() {
    const CW = 72, CH = 52, GAP = 6, LEFT = (W - CW * 3 - GAP * 2) / 2, TOP = 28;
    let cursor = 0, time = 0, shake = 0, idle = 0;
    const built = cell => LEVELS[EMOTIONS[cell]], box = cell => [LEFT + cell % 3 * (CW + GAP), TOP + Math.floor(cell / 3) * (CH + GAP)];
    const frame = (g, x, y) => { for (const [fx, fy, fw, fh] of [[-3, -3, CW + 6, 3], [-3, CH, CW + 6, 3], [-3, 0, 3, CH], [CW, 0, 3, CH]]) g.fillRect(x + fx, y + fy, fw, fh); };
    function choose() {
      const next = built(cursor);
      if (next) { pay(() => { Sound.tone(440, 1320, 0.25); screen = level(next); }); } else { shake = 0.25; Sound.tone(110, 80, 0.15); }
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
          g.fillStyle = c === 4 ? '#cfe2f2' : COLOR[EMOTIONS[c]]; g.fillRect(x + off + 2, y + 2, CW - 4, CH - 4);
          if (c === 4) Hero.draw(g, x + CW / 2 + off, y + CH - 4, 1, 'stand', felt, 2);
          else {
            g.save(); g.beginPath(); g.rect(x + off + 2, y + 2, CW - 4, CH - 4); g.clip();
            FACES[EMOTIONS[c]](g, x + CW / 2 + off, y + CH / 2, INK, PAPER);
            if (!built(c)) { g.globalAlpha = 0.72; g.fillStyle = '#a9a69c'; g.fillRect(x + off, y, CW, CH); }      // not yet
            g.restore();
          }
          if (cursor !== 4 && c === ACROSS - cursor) { g.fillStyle = 'rgba(255, 180, 0, 0.2)'; frame(g, x, y); }      // the opposite of the one chosen, very faintly
          if (built(c) && felt[built(c).name]) { g.fillStyle = INK; g.fillRect(x + CW - 25, y + CH - 11, 23, 9); Font.draw(g, 'FELT', x + CW - 22, y + CH - 9, PAPER); }
          if (here && time % 0.5 < 0.33) { g.fillStyle = '#ffb400'; frame(g, x + off, y); }
        }
        Font.draw(g, cursor === 4 ? 'MANGA BOY' : EMOTIONS[cursor] + (built(cursor) ? '' : ': COMING SOON'), W / 2, 207, INK, 2, 0.5);
      },
    };
  }
  // ---- their faces, each about 60 x 40 around x, y. ink and paper are paler for one with no level yet ----
  function faces() {
    const { disc, rect, line } = Manga.Ink, DROP = '#7fc4f0';
    const drop = (g, x, y, r = 2) => { disc(g, DROP, x, y, r); rect(g, DROP, x, y - r - 2, 1, 3); };
    const arc = (g, c, x, y, w, h, t = 2) => { for (let i = -w; i <= w; i++) rect(g, c, x + i, y + h * (1 - i * i / w / w), 1, t); };      // h below 0 bends it upward
    const star = (g, c, x, y, r) => { for (let i = -r; i <= r; i++) { const k = Math.round((r - Math.abs(i)) * 0.4); rect(g, c, x + i, y - k, 1, k * 2 + 1); rect(g, c, x - k, y + i, k * 2 + 1, 1); } };
    return {
      ANGER(g, x, y, ink, paper) {
        for (let i = 0; i < 14; i++) { rect(g, ink, x - 20 + i, y - 14 + (i >> 1), 1, 5); rect(g, ink, x + 19 - i, y - 14 + (i >> 1), 1, 5); }
        rect(g, paper, x - 17, y - 5, 10, 6); rect(g, paper, x + 7, y - 5, 10, 6); rect(g, paper, x - 12, y + 8, 24, 8);
        rect(g, ink, x - 11, y - 4, 3, 4); rect(g, ink, x + 8, y - 4, 3, 4); rect(g, ink, x - 12, y + 11, 24, 1);
        for (let i = -8; i <= 8; i += 4) rect(g, ink, x + i, y + 8, 1, 8);
      },
      FEAR(g, x, y, ink, paper) {
        for (const k of [-11, 11]) { disc(g, ink, x + k, y - 4, 9); disc(g, paper, x + k, y - 4, 7); rect(g, ink, x + k - 1, y - 5, 3, 3); }
        for (let i = 0; i < 24; i++) rect(g, ink, x - 12 + i, y + 11 + [0, 1, 2, 1][i >> 1 & 3], 1, 2);
        drop(g, x + 27, y - 12); drop(g, x + 30, y + 2);
      },
      JOY(g, x, y, ink, paper) {                                      // eyes shut from smiling so much, and sparkles
        for (const k of [-12, 12]) arc(g, ink, x + k, y - 4, 6, -6, 3);
        for (let j = 0; j < 11; j++) { const w = Math.sqrt(1 - j * j / 121) * 12; rect(g, ink, x - w, y + 4 + j, w * 2 + 1, 1); if (j > 1 && j < 9) rect(g, j > 5 ? '#e8708a' : paper, x - w + 2, y + 4 + j, w * 2 - 3, 1); }
        star(g, paper, x - 28, y - 14, 5); star(g, paper, x + 28, y - 10, 4); star(g, paper, x + 27, y + 14, 3);
      },
      SADNESS(g, x, y, ink, paper) {                                  // tears like waterfalls
        for (const k of [-1, 1]) {
          line(g, ink, x + k * 6, y - 15, x + k * 18, y - 10, 3); rect(g, ink, x + k * 12 - 6, y - 5, 12, 3);
          rect(g, DROP, x + k * 12 - 4, y - 2, 8, 24); rect(g, paper, x + k * 12 - 2, y - 2, 1, 24); rect(g, paper, x + k * 12 + 2, y + 1, 1, 21);
        }
        arc(g, ink, x, y + 13, 5, -4);
      },
      TRUST(g, x, y, ink, paper) {                                    // calm eyes that look right at you, and a heart
        for (const k of [-12, 12]) { disc(g, ink, x + k, y - 5, 6); disc(g, paper, x + k - 2, y - 7, 1.6); rect(g, paper, x + k + 2, y - 3, 2, 2); }
        arc(g, ink, x, y + 6, 8, 4); for (const k of [-1, 1]) disc(g, '#e8708a', x + 26 + k * 2, y + 9, 2.4); for (let j = 0; j < 5; j++) rect(g, '#e8708a', x + 22 + j, y + 11 + j, 9 - j * 2, 1);
      },
      DISGUST(g, x, y, ink, paper) {                                  // one eye half shut, the tongue out, and a smell
        rect(g, ink, x - 18, y - 6, 13, 3); rect(g, paper, x - 17, y - 3, 11, 3); rect(g, ink, x - 13, y - 3, 3, 3); line(g, ink, x - 19, y - 13, x - 6, y - 9, 3);
        line(g, ink, x + 6, y - 7, x + 17, y - 3, 3); line(g, ink, x + 17, y - 3, x + 6, y, 3);
        for (let i = 0; i < 22; i++) rect(g, ink, x - 11 + i, y + 8 + Math.sin(i * 0.6) * 2, 1, 3); rect(g, ink, x + 1, y + 10, 9, 8); rect(g, '#e8708a', x + 2, y + 10, 7, 7); rect(g, ink, x + 5, y + 11, 1, 4);
        for (const k of [-29, 28]) for (let j = 0; j < 26; j++) rect(g, ink, x + k + Math.sin(j * 0.6) * 2, y - 14 + j, 1, 1);
      },
      SURPRISE(g, x, y, ink, paper) {                                 // everything open, and a jagged flash behind
        for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; for (let d = 25; d < 34; d++) { const px = Math.cos(a) * d, py = Math.sin(a) * d * 0.72; rect(g, paper, x + px, y + py, d > 29 ? 2 : 1, d > 29 ? 2 : 1); } }
        for (const k of [-11, 11]) { disc(g, ink, x + k, y - 5, 7); disc(g, paper, x + k, y - 5, 5); rect(g, ink, x + k, y - 5, 1, 1); arc(g, ink, x + k, y - 14, 5, -3); }
        disc(g, ink, x, y + 11, 6); disc(g, '#e8708a', x, y + 13, 3);
      },
      ANTICIPATION(g, x, y, ink, paper) {                             // looking off to the side, waiting
        for (const k of [-12, 12]) { disc(g, ink, x + k, y - 4, 8); disc(g, paper, x + k, y - 4, 6); disc(g, ink, x + k + 3, y - 4, 2.5); rect(g, ink, x + k - 7, y - 15, 14, 2); }
        rect(g, ink, x - 5, y + 9, 10, 2); rect(g, ink, x + 5, y + 8, 2, 2);
        rect(g, ink, x + 13, y + 7, 21, 11); rect(g, paper, x + 14, y + 8, 19, 9); for (const k of [17, 22, 27]) rect(g, ink, x + k, y + 12, 2, 2);
      },
    };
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
      const now = { alive, check: s.check, phase: s.phase, boss: boss ? boss.hp : 0, fight: s.locked && s.phase === 'play' && !s.calm, cheers: { ...s.cheers } }, feat = stage.feat();
      crowd.tension(now.fight ? def.hush || 0.55 + 0.45 * (1 - Math.min(boss ? boss.hp / def.boss : 1, s.hero.hp / 10)) : 0);      // the boss is on! and the closer either one is to losing, the worse it gets
      if (was && was.phase === 'play') {
        let power = 0;
        for (const [id, f] of was.alive) if (!alive.has(id)) {
          power = Math.max(power, thrill[f.kind] || 0);
          if (thrill[f.kind] && f.kind !== 'boss' && !counted.has(who(f))) { counted.add(who(f)); points += FOE; }
        }
        for (const who in now.cheers) if (!was.cheers[who]) { power = Math.max(power, now.cheers[who]); if (!counted.has(who)) { counted.add(who); points += FOE; } }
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
      draw(g) {
        stage.draw(g);
        if (def.dark) { const w = Font.width('' + points) + 8; g.fillStyle = INK; g.fillRect(Math.round(W / 2 - w / 2), 4, w, 11); }
        Font.draw(g, '' + points, W / 2, 7, def.dark ? PAPER : INK, 1, 0.5);
      },
    };
  }

  screen = select();
  return { update: (dt, pad) => screen.update(dt, pad), draw: g => screen.draw(g), tap: (x, y) => screen.tap && screen.tap(x, y), point: (x, y) => screen.point ? screen.point(x, y) : true,
    leave: () => points ? Scores.words(Scores.submit('manga-man', points)) : '',      // giving up still counts
    playing: () => !!screen.playing,
    state: () => ({ points }),                     // for testing
  };
};
