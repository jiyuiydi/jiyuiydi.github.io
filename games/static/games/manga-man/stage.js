'use strict';
// The side-scrolling part of Manga Boy, shared by every emotion's level: the page, the hero, shots, and health.
// An emotion supplies its map and its foes (see anger.js).
//
// Manga.Stage(def, felt, check) -> { update(dt, pad), draw(g), result, check, state }
//   def.sections   maps, 14 rows of text each, joined left to right
//   def.foes(api)  { kindName: { size: [w, h], start?, update?, hit?, touch?, draw } }
//   def.letters    { mapLetter: [kindName, extra fields] }
//   def.begin(state), tick(state, dt, pad)               optional: its own things in the state, and a look at them on every update
//   def.page(g, state), color, dark, lostTitle   optional: its own background, the color of its titles, is that background dark, and what a loss says
//
// Map letters every level has:
//   #  solid          X  cracked, only some foes can break it     w  wall in the background, where things can grow
//   u  not drawn yet: only pencil lines until he's a step away, and rubbed out again soon after, so there's no standing on it
//   1 2 3  panels that come and go in turn, solid only from above  P  checkpoint, on the ground    @  left edge of the boss room
//
// Everything that changes is plain data in one state object, so a level can be copied, replayed and tested without a screen.

// Small pixel drawing helpers
Manga.Ink = {
  rect(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
  disc(g, c, x, y, r) {
    g.fillStyle = c; x = Math.round(x); y = Math.round(y);
    for (let j = -Math.floor(r); j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(x - half, y + j, half * 2 + 1, 1); }
  },
  line(g, c, x0, y0, x1, y1, w = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    g.fillStyle = c;
    for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n - (w - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (w - 1) / 2), w, w);
  },
  drip(g, x, y, r) { const { rect, disc } = Manga.Ink; disc(g, Manga.INK, x, y, r + 1); rect(g, Manga.INK, x - 1, y - r - 3, 3, 4); disc(g, '#7fc4f0', x, y, r); rect(g, '#7fc4f0', x, y - r - 2, 1, 3); if (r > 1) rect(g, '#fff', x - 1, y - 1, 1, 1); },
  say(g, text, x, y) { const { rect } = Manga.Ink, w = Font.width(text) + 8; rect(g, Manga.INK, x - w / 2 - 1, y - 1, w + 2, 13); rect(g, '#fff', x - w / 2, y, w, 11); Font.draw(g, text, x, y + 3, Manga.INK, 1, 0.5); },
  // the popping vein mark: four bent corners around an empty cross
  vein(g, c, x, y, r) {
    const gap = Math.max(1, r * 0.25), t = Math.max(1, Math.round(r * 0.3));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      Manga.Ink.line(g, c, x + sx * gap, y + sy * r, x + sx * (gap + r * 0.15), y + sy * (gap + r * 0.15), t);
      Manga.Ink.line(g, c, x + sx * (gap + r * 0.15), y + sy * (gap + r * 0.15), x + sx * r, y + sy * gap, t);
    }
  },
};

Manga.Stage = (def, felt, check = 0) => {
  const { INK, PAPER, RED, Ink, Hero } = Manga;
  const T = 16, ROWS = 14, W = 256, H = 224, GRAVITY = 900, RUN = 85, JUMP = 310, HEALTH = 10, BEAT = 1.1, INKED = 1.3, RUBBED = 3;      // the undrawn floor: when it's rubbed out, and when it can be drawn again

  // ---- read the map once ----
  const map = [], starts = [], checks = [], captions = [], feats = [];
  let arena = Infinity;
  for (const section of def.sections) {
    const left = map.length, wide = Math.max(...section.rows.map(r => r.length));
    if (section.rows.length !== ROWS) throw new Error(`section "${section.name}" has ${section.rows.length} rows`);
    for (let x = 0; x < wide; x++) {
      map.push(section.rows.map((row, y) => {
        const c = row[x] || ' ', at = left + x;
        if (c === 'P') { checks.push({ x: at * T + 3, y: (y + 1) * T - 20 }); return ' '; }
        if (c === '@') { arena = at * T; return ' '; }
        if (!def.letters[c]) return c;
        const [kind, extra, under = ' '] = def.letters[c];
        starts.push({ kind, ...extra, cx: at * T + T / 2, feet: (y + 1) * T });
        return under;
      }));
    }
    if (section.feat) feats.push({ check: checks.length - 1, x: (left + section.feat[0]) * T, y: section.feat[1] * T });
    for (const [x, y, text] of section.captions || []) captions.push({ x: (left + x) * T, y: y * T, text });
  }
  const COLS = map.length;
  // Has he just made it up onto a ledge that is hard to reach? The number of that section, or -1
  function feat() {
    const h = s.hero, f = feats.find(f => f.check === s.check && h.ground && h.x + h.w > f.x && h.y + h.h <= f.y + 2);
    return f ? f.check : -1;
  }

  // ---- state ----
  let s, result = null;
  const foes = {};
  function begin() {
    const c = checks[check];
    s = {
      time: 0, seed: 7, next: 1, phase: 'intro', t: 0, tiles: map.map(col => col.slice()), check, foes: [], shots: [], marks: [], inked: {}, cheers: {}, cam: 0, locked: false, on: 0, shake: 0,
      hero: { x: c.x, y: c.y, w: 10, h: 20, vx: 0, vy: 0, face: 1, ground: true, late: 0, early: 0, run: 0, hp: HEALTH, safe: 0, stun: 0, aim: 0 },
    };
    if (def.begin) def.begin(s);
    for (const start of starts) add(start.kind, start.cx, start.feet, start);
    for (const f of s.foes) if (foes[f.kind].link) foes[f.kind].link(f);
    s.cam = camera();
  }
  const camera = () => s.locked ? arena : Math.min(COLS * T - W, arena, Math.max(0, s.hero.x + 5 - W / 2));

  // ---- what foes can use ----
  const tile = (x, y) => x < 0 || x >= COLS ? '#' : y < 0 || y >= ROWS ? ' ' : s.tiles[x][y];
  const solid = (x, y) => { const c = tile(x, y); return c === '#' || c === 'X' || c === 'u' && !(s.inked[x + ',' + y] > INKED); };
  const solidAt = (px, py) => solid(Math.floor(px / T), Math.floor(py / T));
  const boxHits = b => {
    for (let x = Math.floor(b.x / T); x <= Math.floor((b.x + b.w - 0.01) / T); x++) for (let y = Math.floor(b.y / T); y <= Math.floor((b.y + b.h - 0.01) / T); y++) if (solid(x, y)) return [x, y];
    return null;
  };
  const overlap = (a, b, inset = 0) => a.x + inset < b.x + b.w && a.x + a.w - inset > b.x && a.y + inset < b.y + b.h && a.y + a.h - inset > b.y;
  const panelOn = n => (s.time / BEAT - (n - 1) + 300) % 3;           // beats since it came, on while under 1.7
  function add(kind, cx, feet, extra = {}) {
    const [w, h] = foes[kind].size, f = { ...extra, kind, id: s.next++, w, h, x: cx - w / 2, y: feet - h, t: 0, mx: 0, my: 0, home: { cx, feet, extra } };
    delete f.cx; delete f.feet;
    if (foes[kind].start) foes[kind].start(f);
    s.foes.push(f);
    return f;
  }
  function kill(f, word = 'POW') {
    mark(word, f.x + f.w / 2, f.y); Sound.tone(500, 60, 0.25, 0.05);
    if (f.again) f.gone = 4; else f.dead = true;                      // foes the player needs come back
  }
  function mark(text, x, y, size = 1, color = INK) { s.marks.push({ text, x, y, size, color, t: 0 }); }
  function hurt(n, fromX) {
    const h = s.hero;
    if (h.safe > 0 || s.phase !== 'play') return;
    h.hp = Math.max(0, h.hp - n); h.safe = 1.3; h.stun = 0.28; h.vy = -130; h.vx = fromX === undefined || fromX > h.x + 5 ? -70 : 70; h.early = 0; s.on = 0;
    Sound.tone(220, 70, 0.2, 0.06);
    if (h.hp <= 0) lose();
  }
  function lose() { s.phase = 'lost'; s.t = 0; Sound.tone(300, 40, 0.7, 0.06); }
  const random = () => { s.seed = (s.seed * 16807) % 2147483647; return s.seed / 2147483647; };
  // Our own scribble, a dumpling on chicken legs, for any level to use
  foes.doodle = {
    size: [18, 16],
    start(f) { f.stay = f.y; },
    update(f, dt) {
      if (!f.here) { if (Math.abs(s.hero.x + 5 - f.x - f.w / 2) < 40) { f.here = true; f.y = -20; f.vy = 0; f.t = 0; Sound.tone(500, 1500, 0.3, 0.04); } return; }
      f.vy += 600 * dt; f.y += f.vy * dt;
      if (f.y > f.stay) { f.y = f.stay; f.vy = f.vy > 60 ? -f.vy * 0.5 : 0; }
      if (overlap(f, s.hero)) { s.hero.hp = Math.min(10, s.hero.hp + 5); f.dead = true; mark('PLOP!', f.x + 9, f.y, 2, '#d9608f'); Sound.tone(600, 1200, 0.2, 0.05); }
    },
    touch: () => 0,
    draw(g, f) {                                                  // our own scribble: a dumpling on chicken legs
      if (!f.here) return;
      const x = f.x + 9, y = f.y, w = Math.round(Math.sin(f.t * 10)), P = '#f5a3c4';
      Ink.line(g, INK, x - 3, y + 11, x - 4 + w, y + 15); Ink.line(g, INK, x + 3, y + 11, x + 4 + w, y + 15); Ink.rect(g, INK, x - 7 + w, y + 15, 4, 1); Ink.rect(g, INK, x + 4 + w, y + 15, 4, 1);
      Ink.disc(g, INK, x, y + 6, 7); Ink.disc(g, P, x, y + 6, 6); Ink.disc(g, INK, x + w, y - 1, 3); Ink.disc(g, P, x + w, y - 1, 2);
      Ink.rect(g, INK, x - 3, y + 4, 1, 3); Ink.rect(g, INK, x + 3, y + 4, 1, 3); Ink.rect(g, '#fff', x - 2, y + 9, 5, 1);
    },
  };
  Object.assign(foes, def.foes({
    T, W, H, arena, get s() { return s; }, get hero() { return s.hero; }, add, kill, mark, hurt, tile, solidAt, boxHits, overlap, random,
    byId: id => s.foes.find(f => f.id === id && !f.dead && !(f.gone > 0)),
    setTile(x, y, c) { s.tiles[x][y] = c; },
    cheer(power, who) { if (!s.cheers[who]) s.cheers[who] = power; },      // something the crowd would like, that isn't beating a foe. it counts once for each who
    win() { s.phase = 'won'; s.t = 0; s.shots = []; },
  }));

  // ---- the hero ----
  function moveHero(dt, pad) {
    const h = s.hero, ride = s.on && s.foes.find(f => f.id === s.on && !f.dead);
    if (ride) { h.x += ride.mx; if (boxHits(h)) h.x -= ride.mx; h.y = ride.y - h.h; }
    h.safe -= dt; h.stun -= dt; h.aim -= dt;
    if (h.stun <= 0) {
      h.vx = pad.x * RUN;
      if (pad.x) h.face = pad.x;
      if (pad.hit.fire && s.shots.length < 3) {
        s.shots.push({ x: h.x + 5 + h.face * 9 - 3, y: h.y + 7, w: 6, h: 4, vx: h.face * 250 }); h.aim = 0.3;
        Sound.tone(900, 300, 0.07, 0.03);
      }
    }
    h.late = h.ground ? 0.08 : h.late - dt;                           // a jump still counts just after an edge
    h.early = pad.hit.action ? 0.1 : h.early - dt;                    // or when pressed just before landing
    if (h.early > 0 && h.late > 0 && h.stun <= 0) { h.vy = -JUMP; h.early = h.late = 0; h.jumping = true; Sound.tone(260, 520, 0.12, 0.025); }
    if (h.jumping && !pad.action && h.vy < -90) h.vy = -90;           // let go early for a short hop
    if (h.vy >= 0) h.jumping = false;
    h.vy = Math.min(h.vy + GRAVITY * dt, 320);

    h.x += h.vx * dt;
    let hit = boxHits(h);
    if (hit) h.x = h.vx > 0 ? hit[0] * T - h.w : (hit[0] + 1) * T;
    if (s.locked) h.x = Math.max(arena + T, h.x);
    const feet = h.y + h.h;
    h.y += h.vy * dt; h.ground = false; s.on = 0;
    hit = boxHits(h);
    if (hit) {
      if (h.vy > 0) { h.y = hit[1] * T - h.h; h.ground = true; } else h.y = (hit[1] + 1) * T;
      h.vy = 0;
    } else if (h.vy >= 0) {
      const now = h.y + h.h, row = Math.floor(now / T), top = row * T;
      for (const x of [h.x + 1, h.x + h.w - 1]) {
        const c = tile(Math.floor(x / T), row);
        if (c >= '1' && c <= '3' && feet <= top + 1 && panelOn(+c) < 1.7) { h.y = top - h.h; h.vy = 0; h.ground = true; }
      }
      if (!h.ground) for (const f of s.foes) {
        if (foes[f.kind].ride && !f.dead && h.x < f.x + f.w - 2 && h.x + h.w > f.x + 2 && feet <= f.y + 4 && now >= f.y - 1) { h.y = f.y - h.h; h.vy = 0; h.ground = true; s.on = f.id; break; }
      }
    }
    h.run = pad.x && h.ground ? h.run + dt * 10 : 0;
    if (h.y > H + 10) {                                               // fell off the page
      h.hp = Math.max(0, h.hp - 2); Sound.tone(400, 50, 0.4, 0.05);
      const c = checks[s.check];
      Object.assign(h, { x: c.x, y: c.y, vx: 0, vy: 0, safe: 1.5, stun: 0.2, face: 1 });
      if (h.hp <= 0) lose();
    }
    checks.forEach((c, i) => { if (i > s.check && h.x >= c.x - 8) { s.check = check = i; mark('SAVED', c.x + 5, c.y - 12); } });
    if (!s.locked && h.x > arena + 28) { s.locked = true; for (let y = 0; y < ROWS; y++) s.tiles[arena / T][y] = '#'; }
  }

  function drawFloor(dt) {                                             // the undrawn floor is inked in ahead of him
    const h = s.hero, cx = Math.floor((h.x + 5) / T), cy = Math.floor((h.y + h.h) / T);
    for (const at in s.inked) if ((s.inked[at] += dt) > RUBBED) delete s.inked[at];
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 2; y++) if (tile(x, y) === 'u' && !((x + ',' + y) in s.inked)) { s.inked[x + ',' + y] = 0; Sound.tone(1200, 1500, 0.03, 0.015); }
  }

  function update(dt, pad) {
    s.time += dt; s.t += dt; s.shake = Math.max(0, s.shake - dt);
    s.marks = s.marks.filter(m => (m.t += dt) < 0.8);
    if (s.phase === 'intro') { if (s.t > 1.8 || s.t > 0.4 && (pad.hit.action || pad.hit.fire)) s.phase = 'play'; return; }
    if (s.phase === 'lost') { if (s.t > 2.6 || s.t > 1 && pad.hit.action) { begin(); s.phase = 'play'; } return; }
    if (s.phase === 'won') {
      const h = s.hero;
      if (s.t > 4) h.x += 260 * dt; else if (!boxHits({ ...h, y: h.y + 2 })) h.y += 2;
      if (s.t > 5.6) result = 'won';
      return;
    }
    moveHero(dt, pad); drawFloor(dt); if (def.tick) def.tick(s, dt, pad); if (s.phase !== 'play') return;
    if (s.phase !== 'play') return;
    s.cam = s.locked ? s.cam + Math.max(-3, Math.min(3, arena - s.cam)) : camera();
    for (const f of s.foes.slice()) {
      if (f.gone > 0) {
        if ((f.gone -= dt) > 0) continue;
        const { cx, feet, extra } = f.home; f.dead = true; mark('POOF', cx, feet - 20); add(f.kind, cx, feet, extra); continue;
      }
      if (f.dead || f.x + f.w < s.cam - 48 || f.x > s.cam + W + 48) continue;
      const x = f.x, y = f.y;
      f.t += dt;
      if (foes[f.kind].update) foes[f.kind].update(f, dt);
      f.mx = f.x - x; f.my = f.y - y;
      if (f.dead || f.gone > 0 || s.phase !== 'play') continue;
      const harm = foes[f.kind].touch ? foes[f.kind].touch(f) : 1;
      const top = foes[f.kind].ride && (s.on === f.id || s.hero.y + s.hero.h <= f.y + 6);
      if (harm && !top && overlap(s.hero, f, 2)) hurt(harm, f.x + f.w / 2);
    }
    for (const shot of s.shots) {
      shot.x += shot.vx * dt;
      if (shot.x < s.cam - 8 || shot.x > s.cam + W + 8 || solidAt(shot.x + 3, shot.y + 2)) { shot.dead = true; continue; }
      let first = null;                                               // whichever foe the shot meets first
      for (const f of s.foes) if (!f.dead && !(f.gone > 0) && foes[f.kind].hit && overlap(shot, f) && (!first || (f.x - first.x) * shot.vx < 0)) first = f;
      if (first && foes[first.kind].hit(first, shot) !== false) shot.dead = true;
    }
    s.shots = s.shots.filter(o => !o.dead); s.foes = s.foes.filter(f => !f.dead);
  }

  // ---- drawing ----
  let dots = null;
  function tone(g) {                                                  // the page reddens the further in you go
    if (!dots) {
      dots = [2, 3, 4].map(size => { const c = makeCanvas(W + 16, H), p = c.getContext('2d'); p.fillStyle = '#f0b8ae'; for (let y = 0; y < H; y += 8) for (let x = y % 16 ? 4 : 0; x < W + 16; x += 8) p.fillRect(x, y, size, size); return c; });
    }
    const deep = Math.min(2, Math.floor(s.cam / (COLS * T - W) * 3));
    g.drawImage(dots[deep], -Math.round(s.cam * 0.4) % 8 - 8, 0);
  }
  function drawTiles(g) {
    const x0 = Math.floor(s.cam / T);
    for (let x = x0; x <= x0 + W / T + 1; x++) for (let y = 0; y < ROWS; y++) {
      const c = tile(x, y), px = x * T, py = y * T;
      if (c === '#' || c === 'X') {
        g.fillStyle = c === 'X' ? '#d8d3c0' : '#8d8a80'; g.fillRect(px, py, T, T);
        g.fillStyle = c === 'X' ? '#b9b39c' : '#a5a296'; g.fillRect(px + 2, py + 2, T - 4, T - 9);
        g.fillStyle = INK;
        if (!solid(x, y - 1)) g.fillRect(px, py, T, 2); if (!solid(x, y + 1) && y < ROWS - 1) g.fillRect(px, py + T - 2, T, 2);
        if (!solid(x - 1, y)) g.fillRect(px, py, 2, T); if (!solid(x + 1, y)) g.fillRect(px + T - 2, py, 2, T);
        if (c === 'X') { Ink.line(g, INK, px + 3, py, px + 9, py + 7); Ink.line(g, INK, px + 9, py + 7, px + 5, py + 15); Ink.line(g, INK, px + 9, py + 7, px + 15, py + 10); }
      } else if (c === 'u') {
        const t = s.inked[x + ',' + y];
        if (t === undefined || t > INKED) { if (t === undefined) { g.fillStyle = '#8fb8dc'; for (let i = 0; i < T; i += 4) { g.fillRect(px + i, py, 2, 1); g.fillRect(px + i, py + 9, 2, 1); } } }
        else if (t < INKED - 0.45 || Math.floor(t * 16) % 2) { g.fillStyle = INK; g.fillRect(px, py, T, 10); g.fillStyle = '#fff'; g.fillRect(px + 1, py + 2, T - 2, 7); }
      } else if (c === 'w') {
        g.fillStyle = '#d9d4c2'; g.fillRect(px, py, T, T);
        g.fillStyle = '#c4beaa'; g.fillRect(px, py + 7, T, 1); g.fillRect(px, py + 15, T, 1); g.fillRect(px + 4, py, 1, 7); g.fillRect(px + 12, py + 8, 1, 7);
      } else if (c >= '1' && c <= '3') {
        const beat = panelOn(+c);
        if (beat < 1.7 && (beat < 1.35 || Math.floor(s.time * 14) % 2)) {
          g.fillStyle = INK; g.fillRect(px, py, T, T); g.fillStyle = '#fff'; g.fillRect(px + 2, py + 2, T - 4, T - 4);
          g.fillStyle = beat < 0.15 ? RED : '#b9b6ac'; g.fillRect(px + 4, py + 4, T - 8, T - 8);
        }
      }
    }
  }
  function box(g, text, x, y, max) {                                  // a caption, as in a comic
    const lines = Font.wrap(text, max), w = Math.max(...lines.map(l => Font.width(l))) + 10, h = lines.length * 8 + 7;
    g.fillStyle = INK; g.fillRect(x, y, w, h); g.fillStyle = '#fff7d0'; g.fillRect(x + 1, y + 1, w - 2, h - 2);
    lines.forEach((l, i) => Font.draw(g, l, x + 5, y + 5 + i * 8, INK));
  }
  function bar(g, x, n, of, color) {
    g.fillStyle = INK; g.fillRect(x, 6, of * 6 + 3, 10);
    for (let i = 0; i < of; i++) { g.fillStyle = i < n ? color : '#4a4852'; g.fillRect(x + 2 + i * 6, 8, 5, 6); }
  }
  function card(g, a, b) {
    g.fillStyle = INK; g.fillRect(0, 72, W, 76); g.fillStyle = PAPER; g.fillRect(0, 75, W, 70);
    Font.draw(g, a, W / 2, 90, def.color || RED, 4, 0.5);
    Font.wrap(b, 220).forEach((l, i) => Font.draw(g, l, W / 2, 120 + i * 9, INK, 1, 0.5));
  }

  function draw(g) {
    const h = s.hero, cam = Math.round(s.cam);
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    if (def.page) def.page(g, s); else tone(g);
    g.save(); g.translate(-cam, s.shake > 0 ? Math.round(Math.sin(s.time * 80) * 2) : 0);
    for (const c of captions) if (c.x < cam + W && c.x > cam - 160) box(g, c.text, c.x, c.y, 120);
    drawTiles(g);
    for (const c of checks) { Ink.rect(g, def.dark ? '#8d8a80' : INK, c.x + 4, c.y - 2, 2, 22); Ink.rect(g, c.x <= checks[s.check].x ? def.color || RED : '#b9b6ac', c.x + 6, c.y - 2, 9, 7); }
    const seen = s.foes.filter(f => !(f.gone > 0) && f.x < cam + W + 160 && f.x + f.w > cam - 160);
    for (const f of seen) if (foes[f.kind].behind) foes[f.kind].behind(g, f);
    for (const f of seen) foes[f.kind].draw(g, f);
    for (const o of s.shots) { Ink.disc(g, INK, o.x + 3, o.y + 2, 3); Ink.rect(g, '#fff', o.x + 2, o.y + 1, 2, 2); }
    if (s.phase !== 'lost' && (h.safe <= 0 || Math.floor(s.time * 20) % 2 || s.phase === 'won')) {
      const pose = (!h.ground && s.phase === 'play' && !(s.wet && s.resting) ? 'jump' : h.run ? 'run' + Math.floor(h.run) % 4 : 'stand') + (h.aim > 0 && s.phase === 'play' ? '!' : '');
      Hero.draw(g, h.x + 5, h.y + h.h, h.face, pose, s.phase === 'won' && s.t > 2.6 ? { ...felt, [def.name]: true } : felt);
    }
    if (s.phase === 'lost') for (let i = 0; i < 8; i++) Ink.disc(g, def.dark ? PAPER : INK, h.x + 5 + Math.cos(i * 0.785) * s.t * 90, h.y + 10 + Math.sin(i * 0.785) * s.t * 90, 3);
    if (def.dark) for (const m of s.marks) for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) Font.draw(g, m.text, m.x + x, m.y - 8 - m.t * 14 + y, PAPER, m.size, 0.5);
    for (const m of s.marks) Font.draw(g, m.text, m.x, m.y - 8 - m.t * 14, m.color, m.size, 0.5);
    g.restore();
    bar(g, 6, h.hp, HEALTH, '#fff');
    if (def.over) def.over(g, s, { bar, card });
    if (s.phase === 'intro') card(g, def.title, def.orders);
    if (s.phase === 'lost' && s.t > 0.7) card(g, def.lostTitle || 'BREATHE', def.advice(s));
    if (s.phase === 'won' && s.t > 2.8) card(g, def.wonTitle, def.wonText);
    g.fillStyle = INK; for (const [x, y, w, k] of [[0, 0, W, 2], [0, H - 2, W, 2], [0, 0, 2, H], [W - 2, 0, 2, H]]) g.fillRect(x, y, w, k);
  }

  begin();
  return { update, draw, feat, get result() { return result; }, get check() { return check; }, get state() { return s; }, set state(v) { s = v; }, checks, cols: COLS, begin(at) { check = at; begin(); } };
};
