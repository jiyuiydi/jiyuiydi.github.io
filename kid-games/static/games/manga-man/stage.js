'use strict';
// The side-scrolling part of Manga Man, shared by every emotion's level: the page, the hero, shots, and health.
// An emotion supplies its map and its foes (see anger.js).
//
// MangaStage(def, felt, check) -> { update(dt, pad), draw(g), result, check, state }
//   def.sections   maps, 14 rows of text each, joined left to right
//   def.foes(api)  { kindName: { size: [w, h], start?, update?, hit?, touch?, draw } }
//   def.letters    { mapLetter: [kindName, extra fields] }
//
// Map letters every level has:
//   #  solid          X  cracked, only some foes can break it     w  wall in the background, where things can grow
//   1 2 3  panels that come and go in turn, solid only from above  P  checkpoint, on the ground    @  left edge of the boss room
//
// Everything that changes is plain data in one state object, so a level can be copied, replayed and tested without a screen.

const INK = '#101018', PAPER = '#f4f1e4', RED = '#e0483c';

// Small pixel drawing helpers
const Ink = {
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
  // the popping vein mark: four bent corners around an empty cross
  vein(g, c, x, y, r) {
    const gap = Math.max(1, r * 0.25), t = Math.max(1, Math.round(r * 0.3));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      Ink.line(g, c, x + sx * gap, y + sy * r, x + sx * (gap + r * 0.15), y + sy * (gap + r * 0.15), t);
      Ink.line(g, c, x + sx * (gap + r * 0.15), y + sy * (gap + r * 0.15), x + sx * r, y + sy * gap, t);
    }
  },
};

// The hero is a blank page: ink hair, no face, no color. felt.anger gives him a frown and a red suit.
const MangaHero = (() => {
  const cache = {};
  function art(pose, felt) {
    const key = pose + (felt.anger ? 'a' : '');
    if (cache[key]) return cache[key];
    const c = makeCanvas(24, 24), g = c.getContext('2d'), r = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x + 4, y + 2, w, h); };
    const suit = felt.anger ? RED : '#fff', shooting = pose.endsWith('!'), step = pose.replace('!', '');
    r('#fff', 5, 4, 8, 6);                                            // the empty face
    r(suit, 5, 10, 7, 5);
    if (step === 'jump') { r(suit, 3, 14, 4, 3); r(suit, 10, 14, 3, 5); } else {
      const [a, b] = { stand: [0, 0], run0: [2, -2], run1: [1, 0], run2: [-2, 2], run3: [0, 1] }[step];
      r(suit, 5 + a, 15, 3, 5); r(suit, 9 + b, 15, 3, 5);
    }
    if (shooting) { r(suit, 11, 9, 5, 4); r('#fff', 16, 9, 2, 4); } else r(suit, 3, 11, 2, 4);
    const out = outlined(c, INK), o = out.getContext('2d'), k = (x, y, w, h) => { o.fillStyle = INK; o.fillRect(x + 4, y + 2, w, h); };
    k(4, 1, 9, 4); k(2, 2, 3, 2); k(0, 4, 5, 2); k(3, 6, 3, 2); k(6, 0, 3, 1); k(11, 0, 2, 1); k(5, 13, 7, 1);
    if (felt.anger) { k(7, 6, 2, 1); k(9, 7, 1, 1); k(12, 6, 1, 1); k(8, 8, 1, 1); k(11, 7, 1, 2); }
    return cache[key] = out;
  }
  // x, y: the middle of his feet
  return { draw(g, x, y, face, pose, felt, k = 1) {
    const c = art(pose, felt);
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(face * k, k); g.drawImage(c, -13, -22); g.restore();
  } };
})();

function MangaStage(def, felt, check = 0) {
  const T = 16, ROWS = 14, W = 256, H = 224, GRAVITY = 900, RUN = 85, JUMP = 310, HEALTH = 10, BEAT = 1.1;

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
      time: 0, seed: 7, next: 1, phase: 'intro', t: 0, tiles: map.map(col => col.slice()), check, foes: [], shots: [], marks: [], cam: 0, locked: false, on: 0, shake: 0,
      hero: { x: c.x, y: c.y, w: 10, h: 20, vx: 0, vy: 0, face: 1, ground: true, late: 0, early: 0, run: 0, hp: HEALTH, safe: 0, stun: 0, aim: 0 },
    };
    for (const start of starts) add(start.kind, start.cx, start.feet, start);
    for (const f of s.foes) if (foes[f.kind].link) foes[f.kind].link(f);
    s.cam = camera();
  }
  const camera = () => s.locked ? arena : Math.min(COLS * T - W, arena, Math.max(0, s.hero.x + 5 - W / 2));

  // ---- what foes can use ----
  const tile = (x, y) => x < 0 || x >= COLS ? '#' : y < 0 || y >= ROWS ? ' ' : s.tiles[x][y];
  const solid = (x, y) => { const c = tile(x, y); return c === '#' || c === 'X'; };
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
  Object.assign(foes, def.foes({
    T, W, H, arena, get s() { return s; }, get hero() { return s.hero; }, add, kill, mark, hurt, tile, solidAt, boxHits, overlap, random,
    byId: id => s.foes.find(f => f.id === id && !f.dead && !(f.gone > 0)),
    setTile(x, y, c) { s.tiles[x][y] = c; },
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
    moveHero(dt, pad);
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
    Font.draw(g, a, W / 2, 90, RED, 4, 0.5);
    Font.wrap(b, 220).forEach((l, i) => Font.draw(g, l, W / 2, 120 + i * 9, INK, 1, 0.5));
  }

  function draw(g) {
    const h = s.hero, cam = Math.round(s.cam);
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    tone(g);
    g.save(); g.translate(-cam, s.shake > 0 ? Math.round(Math.sin(s.time * 80) * 2) : 0);
    for (const c of captions) if (c.x < cam + W && c.x > cam - 160) box(g, c.text, c.x, c.y, 120);
    drawTiles(g);
    for (const c of checks) { Ink.rect(g, INK, c.x + 4, c.y - 2, 2, 22); Ink.rect(g, c.x <= checks[s.check].x ? RED : '#b9b6ac', c.x + 6, c.y - 2, 9, 7); }
    const seen = s.foes.filter(f => !(f.gone > 0) && f.x < cam + W + 160 && f.x + f.w > cam - 160);
    for (const f of seen) if (foes[f.kind].behind) foes[f.kind].behind(g, f);
    for (const f of seen) foes[f.kind].draw(g, f);
    for (const o of s.shots) { Ink.disc(g, INK, o.x + 3, o.y + 2, 3); Ink.rect(g, '#fff', o.x + 2, o.y + 1, 2, 2); }
    if (s.phase !== 'lost' && (h.safe <= 0 || Math.floor(s.time * 20) % 2 || s.phase === 'won')) {
      const pose = (!h.ground && s.phase === 'play' ? 'jump' : h.run ? 'run' + Math.floor(h.run) % 4 : 'stand') + (h.aim > 0 && s.phase === 'play' ? '!' : '');
      MangaHero.draw(g, h.x + 5, h.y + h.h, h.face, pose, s.phase === 'won' && s.t > 2.6 ? { ...felt, [def.name]: true } : felt);
    }
    if (s.phase === 'lost') for (let i = 0; i < 8; i++) Ink.disc(g, INK, h.x + 5 + Math.cos(i * 0.785) * s.t * 90, h.y + 10 + Math.sin(i * 0.785) * s.t * 90, 3);
    for (const m of s.marks) Font.draw(g, m.text, m.x, m.y - 8 - m.t * 14, m.color, m.size, 0.5);
    g.restore();
    bar(g, 6, h.hp, HEALTH, '#fff');
    if (def.over) def.over(g, s, { bar, card });
    if (s.phase === 'intro') card(g, def.title, def.orders);
    if (s.phase === 'lost' && s.t > 0.7) card(g, 'BREATHE', def.advice(s));
    if (s.phase === 'won' && s.t > 2.8) card(g, def.wonTitle, def.wonText);
    g.fillStyle = INK; for (const [x, y, w, k] of [[0, 0, W, 2], [0, H - 2, W, 2], [0, 0, 2, H], [W - 2, 0, 2, H]]) g.fillRect(x, y, w, k);
  }

  begin();
  return { update, draw, feat, get result() { return result; }, get check() { return check; }, get state() { return s; }, set state(v) { s = v; }, checks, cols: COLS, begin(at) { check = at; begin(); } };
}
