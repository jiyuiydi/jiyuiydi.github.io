'use strict';
// Sadness. Stop fighting it, and it holds you up: in the water, moving sinks him and resting lifts him. The other half of Joy. (Design: sadness.md)
//
//   N  a fine one: swollen with held-in tears. ask three times (shoot), and he cries, and fills the pool he's in
//   Q  cheer-upper: the only enemy. his signs hurt, and nobody can cry near him      c  rain cloud: follows him, and his jumps are short
//   S  a shelter with someone in it, where the cloud gives up                         Y  umbrella: a boat that goes while he stands still
//   k  a leak in the ceiling      L  gloom: slow, and no jumping, and no harm         E  the doodle, who walks along with him in it
//   B  the boss                   D  the doodle, with health (stage.js)
//
// Each section can have pools: [[from column, to column, y of the top, y once someone has cried], ...]
// In the state: pools { x0, x1, y, to, low, high }   wet  is he in one   swim  his speed up or down in it   breath  seconds left   cloud  is it over him
Manga.Sadness = (() => {
  const { INK, PAPER, RED, Ink } = Manga, { rect, disc, line, say, drip } = Ink;
  const SKY = '#d3dbe6', RAIN = '#b6c2d3', BLUE = '#5a86d0', PALE = '#a9c4ea', DROP = '#7fc4f0', YELLOW = '#f6cf4a', TEARS = 5, BREATH = 8, SINK = 28, RISE = 52;
  const JOY = [[40, 60, 40, '#f08aa8'], [110, 110, 46, '#f6cf4a'], [170, 50, 36, '#6cc4d8'], [215, 120, 40, '#8fd07a'], [262, 70, 34, '#c08ae0']];
  let api = null;
  const poolAt = (s, x) => s.pools.find(p => x >= p.x0 && x < p.x1);

  // Someone round, r across the middle. crying: tears run off both sides. glad: small, and better now
  function person(g, x, feet, r, time, { crying = false, glad = false } = {}) {
    const y = feet - r, wob = crying || glad ? 0 : Math.round(Math.sin(time * 9));
    disc(g, INK, x, y, r + 1.4); disc(g, crying ? PALE : '#fff', x, y, r);
    for (const k of [-1, 1]) {
      const ex = x + k * r * 0.4;
      if (crying) { rect(g, INK, ex - r * 0.14, y - r * 0.1, r * 0.28, 2); for (let j = 0; j < r + 16; j += 2) rect(g, DROP, ex + k * j * 0.5 - 2, y + j * j * 0.03, 4, 3); }
      else if (glad) { line(g, INK, ex - 2, y - 1, ex, y - 3); line(g, INK, ex, y - 3, ex + 2, y - 1); }
      else { disc(g, INK, ex, y - r * 0.08, r * 0.12); disc(g, DROP, ex + wob * 0.5, y + r * 0.06, r * 0.1); line(g, INK, ex + k * r * 0.2, y - r * 0.3, ex - k * r * 0.18, y - r * 0.42, 2); }
    }
    if (glad) for (let i = -2; i <= 2; i++) rect(g, INK, x + i, y + 4 - (i * i >> 1), 1, 1);
    else for (let i = -Math.floor(r * 0.2); i <= r * 0.2; i++) rect(g, INK, x + i, y + r * 0.5 + (crying ? Math.abs(i) * 0.5 : (i + wob) & 1), 1, 2);
  }
  function grinner(g, x, y, time, flash) {
    rect(g, INK, x - 9, y + 11, 18, 18); rect(g, flash ? '#fff' : RED, x - 7, y + 12, 14, 13); disc(g, INK, x, y, 14); disc(g, flash ? '#fff' : YELLOW, x, y, 12.6);
    for (const k of [-5, 5]) rect(g, INK, x + k - 1, y - 5, 3, 5); rect(g, INK, x - 8, y + 2, 16, 7); rect(g, '#fff', x - 7, y + 3, 14, 4); for (let i = -5; i < 7; i += 3) rect(g, INK, x + i, y + 3, 1, 4);
    for (const k of [-1, 1]) line(g, INK, x + k * 9, y + 15, x + k * 19, y + 8 + Math.sin(time * 8 + k) * 5, 4);
  }

  // Everything the water does to him. This runs after he has moved
  function swim(s, dt, pad) {
    const h = s.hero, p = poolAt(s, h.x + 5), deep = p ? h.y + 10 - p.y : -99, was = s.wet;
    for (const q of s.pools) q.y += Math.max(-46 * dt, Math.min(46 * dt, q.to - q.y));
    s.wet = deep > (was ? -4 : 0) && !(h.jumping && h.vy < 0 && h.y + 4 < p.y);
    if (!s.wet) { s.breath = Math.min(BREATH, s.breath + dt * 5); return; }
    const under = h.y + 3 > p.y;
    if (!was) { s.swim = Math.min(150, Math.max(0, h.vy)); Sound.hiss(0.12, 0.05); }
    if (h.early > 0 || h.jumping) {
      if (under) { h.jumping = false; h.early = 0; s.breath -= 0.6; api.mark('o', h.x + 5, h.y - 2, 1, '#3a5a98'); Sound.tone(180, 140, 0.06, 0.03); }
      else if (!h.jumping) { h.late = 0.08; return; }                 // at the top a jump is a jump, on the next update
      else return;
    }
    const slow = h.vx * dt * 0.3; h.x -= slow; if (api.boxHits(h)) h.x += slow;
    const rest = s.resting = !pad.x, top = p.y - 9;                    // top: where he floats
    s.swim += ((rest ? -RISE : SINK) - s.swim) * Math.min(1, dt * (rest ? 5 : 3));
    if (rest && h.y + s.swim * dt < top && h.y > top - 6) { s.swim = (top + Math.sin(s.time * 3) * 1.2 - h.y) * 6; }
    h.vy = s.swim - 900 * dt; h.late = under ? 0 : 0.08;
    if (!under) { s.breath = Math.min(BREATH, s.breath + dt * 5); return; }
    s.breath -= dt;
    if (Math.floor(s.breath * 1.5) !== Math.floor((s.breath + dt) * 1.5)) api.mark('o', h.x + 5 + h.face * 4, h.y, 1, '#3a5a98');
    if (s.breath <= 0) { s.breath = 2; h.safe = 0; api.hurt(1); }
  }

  function foes(a) {
    api = a;
    const { T, H, arena, add, kill, mark, hurt, solidAt, boxHits, overlap, random, cheer } = api;
    const gapTo = f => api.hero.x + 5 - f.x - f.w / 2, FLOOR = 12 * T;
    const SIGNS = ['SMILE!', 'CHEER UP!', 'BE HAPPY!', 'IT COULD BE WORSE!'];

    return {
      fine: {
        size: [50, 50],
        start(f) { f.hp = 3; f.r = 24; f.cry = 0; f.told = 0; f.floor = f.y + f.h; },
        update(f, dt) {
          const s = api.s, h = api.hero, p = poolAt(s, f.x + f.w / 2); f.told -= dt;
          const x = f.x + f.w / 2, small = f.cry > 0 ? 9 : 24; f.r += Math.max(-9 * dt, Math.min(16 * dt, small - f.r));
          if (f.cry > 0) {
            f.cry += dt; if (Math.floor(f.t * 4) !== Math.floor((f.t - dt) * 4) && f.cry < 3.4) Sound.tone(620, 420, 0.12, 0.025);
            const pest = s.foes.find(o => o.kind === 'cheerer' && !o.dead && Math.abs(o.x - f.x) < 190);
            if (pest && f.cry > 1.1) { f.cry = 0; f.hp = 3; f.line = 'SORRY. I\'M FINE.'; f.told = 2; if (p) p.to = p.low; Sound.tone(300, 400, 0.2, 0.04); }
          }
          const feet = f.cry > 3 && p ? Math.min(f.floor, p.y + 7) : f.floor;
          f.w = f.h = f.r * 2; f.x = x - f.r; f.y = feet - f.h;
          if (!f.cry && overlap(h, f, 1)) { const left = h.x + 5 < x, was = h.x; h.x = left ? f.x - h.w : f.x + f.w; if (boxHits(h)) h.x = was; }      // there's no getting past him
        },
        touch: () => 0,
        hit(f) {
          if (f.cry > 0) return false;
          f.hp--; f.told = 1.5; f.line = ['I\'M NOT FINE.', 'I\'M FINE!', 'I\'M FINE.'][f.hp]; Sound.tone(300 + f.hp * 60, 260, 0.12, 0.04);
          if (f.hp <= 0) { f.cry = 0.01; const p = poolAt(api.s, f.x + f.w / 2); if (p) p.to = p.high; cheer(0.3, f.id); }
        },
        draw(g, f) {
          const x = f.x + f.w / 2, feet = f.y + f.h; person(g, x, feet, f.r, f.t, { crying: f.cry > 0 && f.cry < 3.4, glad: f.cry >= 3.4 });
          if (f.told > 0) say(g, f.line, x, f.y - 17); else if (!f.cry && Math.abs(gapTo(f)) < 120 && f.t % 5 < 1.6) say(g, '...', x, f.y - 17);
          else if (f.cry > 3.6 && f.cry < 5.6) say(g, 'THANKS.', x, f.y - 17);
        },
      },

      cheerer: {
        size: [28, 42],
        start(f) { f.hp = 3; f.wait = 1; f.sore = 0; },
        update(f, dt) {
          f.sore -= dt; if (f.x + 14 > api.s.cam + 262 || Math.abs(gapTo(f)) > 210) return;      // not until he can be seen
          if ((f.wait -= dt) <= 0) { f.wait = 1.9; add('sign', f.x + 14, f.y + 26 + (random() < 0.5 ? 0 : 12), { face: Math.sign(gapTo(f)) || -1, word: SIGNS[Math.floor(random() * 3)] }); Sound.tone(700, 900, 0.1, 0.03); }
        },
        hit(f) { f.hp--; f.sore = 0.25; Sound.tone(500, 300, 0.08, 0.04); if (f.hp <= 0) kill(f, 'YOU\'LL THANK ME!'); },
        draw(g, f) { grinner(g, f.x + 14, f.y + 14, f.t, f.sore > 0 && Math.floor(f.sore * 30) % 2); if (f.t % 6 < 2.2) say(g, SIGNS[3], f.x + 14, f.y - 16); },
      },
      sign: {
        size: [44, 13],
        start(f) { const x = f.x + f.w / 2; f.w = Font.width(f.word) + 10; f.x = x - f.w / 2 + f.face * 20; },
        update(f, dt) { f.x += f.face * 92 * dt; f.y += Math.sin(f.t * 5) * 14 * dt; if (f.t > 4 || solidAt(f.x + f.w / 2, f.y + 6)) f.dead = true; },
        hit(f) { f.dead = true; mark('CRACK', f.x + f.w / 2, f.y); Sound.tone(400, 200, 0.06, 0.04); },
        draw(g, f) { rect(g, INK, f.x, f.y, f.w, 13); rect(g, YELLOW, f.x + 2, f.y + 2, f.w - 4, 9); Font.draw(g, f.word, f.x + f.w / 2, f.y + 4, INK, 1, 0.5); },
      },

      cloud: {
        size: [34, 18],
        update(f, dt) {
          const s = api.s, h = api.hero;
          if (f.leave) { f.x += 50 * dt; f.y -= 40 * dt; if (f.y < -30) f.dead = true; return; }
          if (!f.on) { if (Math.abs(gapTo(f)) < 60) { f.on = true; mark('DRIP', f.x + 17, f.y); } return; }
          const k = Math.min(1, dt * 4); f.x += (h.x + 5 - 17 - f.x) * k; f.y += (Math.max(24, h.y - 50) - f.y) * k; s.cloud = 0.2;
        },
        touch: () => 0,
        draw(g, f) {
          const { x, y } = f; if (!f.leave) for (let i = 0; i < 7; i++) { const q = (f.t * 2 + i * 0.37) % 1; line(g, BLUE, x + 4 + i * 4.4, y + 18 + q * 26, x + 3 + i * 4.4, y + 22 + q * 26); }
          for (const [c, m] of [[INK, 0], ['#8f9aa8', 1.5]]) { disc(g, c, x + 9, y + 11, 8.5 - m); disc(g, c, x + 18, y + 7, 9.5 - m); disc(g, c, x + 27, y + 11, 7.5 - m); }
          for (const k of [14, 21]) rect(g, INK, x + k, y + 7, 2, 2); rect(g, INK, x + 16, y + 12, 4, 1);
        },
      },
      shelter: {
        size: [64, 52],
        start(f) { f.stay = 0; },
        update(f, dt) {
          const s = api.s, h = api.hero, c = s.foes.find(o => o.kind === 'cloud' && o.on && !o.leave), inside = h.x > f.x + 4 && h.x + h.w < f.x + f.w - 4 && h.ground;
          f.stay = inside ? f.stay + dt : 0;
          if (c && f.stay > 1.1) { c.leave = true; cheer(0.35, f.id); mark('WHEW', h.x + 5, h.y - 4); Sound.tone(400, 700, 0.25, 0.04); }
        },
        touch: () => 0,
        behind(g, f) {
          const { x, y } = f, on = f.stay > 0; rect(g, '#e7ecf3', x + 4, y + 6, 56, 46); for (const k of [4, 58]) rect(g, INK, x + k, y + 4, 3, 48);
          rect(g, INK, x - 5, y - 2, 74, 9); rect(g, '#8a6ad0', x - 3, y, 70, 5); rect(g, INK, x + 34, y + 40, 22, 3); rect(g, INK, x + 37, y + 43, 2, 9); rect(g, INK, x + 51, y + 43, 2, 9);
          person(g, x + 46, y + 41, 9, f.t, { glad: on }); if (on) say(g, 'THERE\'S ROOM.', x + 32, y - 18);
        },
        draw() { },
      },

      umbrella: {
        size: [48, 10], ride: true,
        start(f) { f.x0 = f.x; f.off = 0; },
        update(f, dt) {
          const s = api.s, p = poolAt(s, f.x + 24), on = s.on === f.id; if (p) f.y = p.y - 7 + Math.sin(f.t * 2) * 1.5;
          f.off = on ? 0 : f.off + dt;
          const v = on ? Math.abs(api.hero.vx) < 1 ? 48 : 0 : f.off > 2.5 && f.x > f.x0 ? -80 : 0, x = f.x + v * dt;
          if (p && x > p.x0 + 2 && x + f.w < p.x1 - 2) f.x = x;
        },
        touch: () => 0,
        draw(g, f) {
          const x = f.x + 24, y = f.y; line(g, INK, x, y + 4, x, y - 26, 2); line(g, INK, x, y - 26, x + 5, y - 29, 2); line(g, INK, x + 5, y - 29, x + 7, y - 25, 2);
          for (let j = 0; j < 15; j++) { const w = 24 * Math.sqrt(1 - j * j / 225); rect(g, INK, x - w, y + j, w * 2, 1); if (j > 1 && j < 13) for (let i = 0; i < 4; i++) rect(g, i % 2 ? '#f4f1e4' : RED, x - w + 1.5 + i * (w - 1.5) / 2, y + j, (w - 1.5) / 2 + 0.5, 1); }
        },
      },
      leak: {
        size: [8, 8], start(f) { f.wait = f.home.cx / T % 4 * 0.4; f.y -= 6; },
        update(f, dt) { if ((f.wait += dt) > 1.7) { f.wait = 0; add('drop', f.x + 4, f.y + 12); } },
        touch: () => 0, draw(g, f) { drip(g, f.x + 4, f.y + 3, 1 + f.wait * 1.6); },
      },
      drop: {
        size: [6, 9], start(f) { f.vy = 30; },
        update(f, dt) { const p = poolAt(api.s, f.x + 3); f.vy = Math.min(230, f.vy + 420 * dt); f.y += f.vy * dt; if (boxHits(f) || f.y > H || p && f.y > p.y) f.dead = true; },
        draw(g, f) { drip(g, f.x + 3, f.y + 5, 3); },
      },

      gloom: {
        size: [480, 192], touch: () => 0,
        update(f, dt) {
          const h = api.hero; if (h.x < f.x || h.x > f.x + f.w) return;
          const back = h.vx * dt * 0.42; h.x -= back; if (boxHits(h)) h.x += back; if (h.jumping) { h.jumping = false; h.vy = 0; }
        },
        behind(g, f) { for (let i = 0; i < f.w; i += 6) { const k = Math.min(1, i / 70, (f.w - i) / 70), len = (70 + 60 * Math.abs(Math.sin(i * 1.7))) * k; rect(g, '#6a7894', f.x + i, 0, i % 12 ? 1 : 2, len + Math.sin(f.t + i) * 3); } },
        draw() { },
      },
      friend: {                                                        // doesn't say anything. just comes along
        size: [18, 16],
        update(f, dt) {
          const h = api.hero, gloom = api.s.foes.find(o => o.kind === 'gloom');
          if (!f.on) { if (Math.abs(gapTo(f)) < 26) { f.on = true; f.t = 0; } return; }
          if (f.bye || !gloom || h.x > gloom.x + gloom.w + 10) { if (!f.bye) { f.bye = 0.01; h.hp = Math.min(10, h.hp + 5); mark('PLOP!', f.x + 9, f.y - 4, 2, '#d9608f'); Sound.tone(600, 1200, 0.2, 0.05); cheer(0.3, f.id); } f.bye += dt; f.y -= 130 * dt; if (f.y < -30) f.dead = true; return; }
          const to = h.x - h.face * 20 - 4, step = Math.min(60 * dt, Math.abs(to - f.x)); f.go = Math.abs(to - f.x) > 1; f.x += Math.sign(to - f.x) * step;
        },
        touch: () => 0,
        draw(g, f) {
          const x = f.x + 9, y = f.y, w = f.go ? Math.round(Math.sin(f.t * 10)) : 0, P = '#f5a3c4';
          line(g, INK, x - 3, y + 11, x - 4 + w, y + 15); line(g, INK, x + 3, y + 11, x + 4 - w, y + 15); rect(g, INK, x - 7 + w, y + 15, 4, 1); rect(g, INK, x + 3 - w, y + 15, 4, 1);
          disc(g, INK, x, y + 6, 7); disc(g, P, x, y + 6, 6); disc(g, INK, x, y - 1, 3); disc(g, P, x, y - 1, 2); rect(g, INK, x - 3, y + 5, 1, 2); rect(g, INK, x + 3, y + 5, 1, 2);
          if (f.on && !f.bye) { line(g, INK, x, y - 4, x, y - 18, 1); for (let j = 0; j < 8; j++) { const n = 12 * Math.sqrt(1 - (8 - j) * (8 - j) / 81); rect(g, INK, x - n, y - 25 + j, n * 2, 1); if (j) rect(g, YELLOW, x - n + 1, y - 25 + j, n * 2 - 2, 1); } }      // it brought an umbrella
        },
      },

      // There's nothing to beat. Its bar is the tears it has left. Each sob lifts the water, until he is level with its face
      boss: {
        size: [120, 150],
        start(f) { Object.assign(f, { hp: TEARS, mode: 'hello', next: 3, tear: 3, pest: 0, looks: 0, back: 1, told: 0, x: arena + 8 * T - 60 }); },
        update(f, dt) {
          const s = api.s, h = api.hero; f.told -= dt;
          if (!s.locked || Math.abs(s.cam - arena) > 1) { f.t = 0; return; }
          const p = poolAt(s, arena + 40), cx = f.x + 60; f.sob = Math.max(0, (f.sob || 0) - dt);
          if (f.mode === 'hello') { if (f.t > 2.6) f.mode = 'cry'; return; }
          if (f.mode === 'cry') {
            p.to = p.low - (TEARS - f.hp) * 19;
            if ((f.next -= dt) <= 0) {
              f.next = 8; f.sob = 1.6; f.hp--; s.shake = 0.25; Sound.tone(260, 120, 0.7, 0.07); Sound.hiss(0.5, 0.04);
              for (const k of [-1, 1]) add('wave', cx + k * 30, FLOOR, { face: k });
              if (f.hp === (f.looks ? 1 : 3) && f.looks < 2) { f.looks++; f.pest = 2.4; }      // twice, and no more
              if (f.hp <= 0) { f.mode = 'turn'; f.t = 0; f.sob = 0; s.calm = true; p.to = p.low - TEARS * 19; for (const o of s.foes) if (['tear', 'sign', 'wave', 'meddler'].includes(o.kind)) o.dead = true; return; }
            }
            if (f.pest > 0 && (f.pest -= dt) <= 0) add('meddler', h.x < cx ? arena + T + 16 : arena + 15 * T - 16, FLOOR, { face: h.x < cx ? 1 : -1 });
            if (f.hp < 4 && (f.tear -= dt) <= 0) { f.tear = 2.7; add('tear', Math.max(arena + 1.8 * T, Math.min(arena + 14.2 * T, h.x + 5)), 0); }
          } else if (f.mode === 'turn') {
            const d = h.x + 5 - cx; if (Math.abs(d) < 66) f.x = Math.max(arena + 1.5 * T, Math.min(arena + 15 * T - 124, f.x - (Math.sign(d) || 1) * 45 * dt));      // so he isn't in front of its face
            f.back = Math.max(0, f.back - dt * 0.8); if (f.t > 4.2) { f.mode = 'room'; f.t = 0; f.stay = 0; }
          } else if (f.mode === 'room') {
            p.to = p.low; f.x = Math.min(arena + 15 * T - 124, f.x + 14 * dt);
            f.stay = h.ground && Math.abs(h.vx) < 1 && p.y > FLOOR - 4 && h.x > f.x - 70 ? f.stay + dt : 0;
            if (f.stay > 2.2) { f.mode = 'done'; api.win(); }
          }
        },
        touch: () => 0,
        hold(f) {                                                      // it has been told to stop, one way or another
          if (f.mode !== 'cry') return false;
          f.told = 2; f.next = Math.max(f.next, 5); if (f.hp < TEARS) f.hp++; Sound.tone(300, 420, 0.2, 0.04);
        },
        hit(f, shot) { if (!shot || Math.abs(shot.x - f.x - 60) > 48) return false; return this.hold(f); },
        behind(g, f) {
          const s = api.s, fade = f.mode === 'done' ? Math.max(0, 1 - Math.max(0, s.t - 1.2) / 1.2) : 1; if (fade <= 0) return;
          const x = f.x + 60 + (f.sob > 0 ? Math.round(Math.sin(f.t * 40) * 2) : 0), y = 98 + Math.sin(f.t * 1.3) * 1.5, front = 1 - f.back;
          g.save(); g.globalAlpha = fade;
          disc(g, INK, x, y + 78, 63); disc(g, '#6f94d6', x, y + 78, 61.4); disc(g, INK, x, y, 45); disc(g, '#7fa2de', x, y, 43.4);
          for (let i = 0; i < 11; i++) rect(g, '#4a68a8', x - 30 + i * 6, y - 40 + Math.abs(i - 5) * 3.6, 2, 22 - Math.abs(i - 5) * 1.6);
          if (front < 0.5) { for (let i = 0; i < 7; i++) rect(g, '#5a7cc0', x - 1, y + 40 + i * 9, 2, 5); for (const k of [-1, 1]) if (f.mode === 'cry') for (let i = 0; i < 3; i++) { const q = (f.t * 0.9 + i / 3) % 1; disc(g, DROP, x + k * (40 + q * 16), y + 4 + q * q * 70, 3); } }
          else {
            const open = f.mode !== 'done';
            for (const k of [-15, 15]) { const ex = x + k - 6 * Math.max(0, f.back * 2); line(g, INK, ex - 7, y - 9 + (k < 0 ? 3 : -2), ex + 7, y - 9 + (k < 0 ? -2 : 3), 3); if (open) { disc(g, INK, ex, y + 4, 6.5); disc(g, '#fff', ex - 2, y + 1, 2.2); } else { line(g, INK, ex - 6, y + 4, ex, y + 7, 2); line(g, INK, ex, y + 7, ex + 6, y + 4, 2); } rect(g, DROP, ex - 1, y + 12, 3, 9); }
            for (let i = -7; i <= 7; i++) rect(g, INK, x - 3 + i, y + 26 + (open ? i * i * 0.05 : -i * i * 0.05), 1, 2);
          }
          g.restore();
        },
        draw(g, f) {
          const s = api.s, h = s.hero, x = f.x + 60;
          if (f.mode === 'hello' && s.locked && f.t > 0.3) say(g, 'IT\'S NOTHING. GO ON WITHOUT ME.', arena + 8 * T, 30);
          if (f.told > 0) say(g, 'SORRY. I\'M FINE.', x, 38); else if (f.mode === 'cry' && f.next < 1) say(g, 'SNIFF.', x, 38);
          if (f.mode === 'turn' && f.t > 1.3) say(g, 'OH. YOU\'RE STILL HERE.', x - 20, 34);
          if (f.mode === 'room' && f.t > 2.5) say(g, 'THERE\'S ROOM, IF YOU WANT.', arena + 8 * T, 34);
          if (f.mode === 'done') { const t = Math.max(0, Math.min(1, (s.t - 1.3) / 1.2)); if (t > 0 && t < 1) for (let i = 0; i < 7; i++) { const q = Math.max(0, t - i * 0.05); disc(g, i % 2 ? BLUE : PALE, x + (h.x + 5 - x) * q, 110 + (h.y + 8 - 110) * q - Math.sin(q * 3.14) * 30, 7 - i * 0.7); } }
        },
      },
      wave: {                                                          // rest, and it goes under him
        size: [22, 24],
        update(f, dt) {
          const s = api.s, h = api.hero, p = poolAt(s, arena + 40); f.x += f.face * 95 * dt; f.y = p.y - 14;
          if (f.x < arena + T - 6 || f.x + f.w > arena + 15 * T + 6) { f.dead = true; return; }
          if (f.passed || FLOOR - p.y < 26 || !overlap(h, f)) return;
          f.passed = true; if (Math.abs(h.vx) > 20) { hurt(1); s.swim = 140; mark('SPLASH', h.x + 5, h.y); } else { s.swim = -70; Sound.tone(300, 420, 0.15, 0.025); }
        },
        touch: () => 0,
        draw(g, f) { const k = f.face; for (let i = 0; i < 22; i++) { const n = 14 * Math.sin(i / 21 * 3.14) + 1; rect(g, '#f4f8ff', f.x + i, f.y + 14 - n, 1, 3); rect(g, PALE, f.x + i, f.y + 17 - n, 1, n); } disc(g, '#f4f8ff', f.x + 11 + k * 9, f.y + 3, 3); },
      },
      tear: {
        size: [16, 20],
        start(f) { f.y = -30; },
        update(f, dt) { const p = poolAt(api.s, arena + 40); if (f.t < 0.95) return; f.y += 260 * dt; if (f.y > p.y - 4) { f.dead = true; Sound.hiss(0.1, 0.06); mark('PLIP', f.x + 8, p.y); } },
        touch: f => f.t < 0.95 ? 0 : 1,
        behind(g, f) { const p = poolAt(api.s, arena + 40), w = 4 + Math.min(1, f.t / 0.95) * 9; for (let j = -2; j <= 2; j++) rect(g, '#33507e', f.x + 8 - w + Math.abs(j) * 2, p.y + 4 + j, w * 2 - Math.abs(j) * 4, 1); },
        draw(g, f) { drip(g, f.x + 8, f.y + 11, 8); },
      },
      meddler: {                                                       // the cheer-upper again, in a rubber ring. one shot is enough. he throws one sign, and goes
        size: [28, 40],
        start(f) { f.wait = 2.6; },
        update(f, dt) { const p = poolAt(api.s, arena + 40); f.y = p.y - 30; if ((f.wait -= dt) <= 0) { f.wait = 99; add('card', f.x + 14, f.y + 10, { face: f.face }); } if (f.wait < 97 && f.wait > 9) { kill(f, 'YOU\'RE WELCOME!'); } },
        touch: () => 0,
        hit(f) { kill(f, 'YOU\'LL THANK ME!'); },
        draw(g, f) { grinner(g, f.x + 14, f.y + 14, f.t, false); disc(g, INK, f.x + 14, f.y + 34, 15); disc(g, '#f08aa8', f.x + 14, f.y + 34, 13.5); rect(g, '#fff', f.x + 8, f.y + 22, 5, 24); if (f.wait > 1) say(g, 'IT COULD BE WORSE!', f.x + 14 + f.face * 34, f.y - 16); },
      },
      card: {
        size: [40, 13],
        update(f, dt) { const s = api.s, b = s.foes.find(o => o.kind === 'boss'); f.x += f.face * 62 * dt; f.y = f.home.feet - 13 - Math.sin(Math.min(1, f.t / 1.4) * 3.14) * 24; if (Math.abs(f.x + 20 - b.x - 60) < 34) { f.dead = true; foesOf.boss.hold(b); } },
        touch: () => 0,
        hit(f) { f.dead = true; mark('CRACK', f.x + 20, f.y); Sound.tone(400, 200, 0.06, 0.04); },
        draw(g, f) { rect(g, INK, f.x, f.y, 40, 13); rect(g, YELLOW, f.x + 2, f.y + 2, 36, 9); Font.draw(g, 'SMILE!', f.x + 20, f.y + 4, INK, 1, 0.5); },
      },
    };
  }
  let foesOf = null;

  function wave(g, x0, x1, y, time) { for (let x = Math.max(0, x0); x < Math.min(256, x1); x += 2) rect(g, '#f4f8ff', x, y + Math.sin(x * 0.16 + time * 2.4) * 1.5, 2, 2); }
  return {
    name: 'sadness', title: 'SADNESS', orders: 'YOUR ORDERS: FEEL NOTHING. CONQUER IT.', color: '#4a74c0', boss: TEARS, hush: 0.35,
    wonTitle: 'CONQUERED', wonText: 'STRANGE. NOTHING CHANGED, AND YOU FEEL BETTER.', lostTitle: 'REST A MINUTE',
    advice: s => s.locked ? 'YOU CAN\'T FIX IT. JUST STAY.' : ['MOVING MAKES YOU SINK.', 'LET IT CARRY YOU.', 'ASK HIM AGAIN.'][Math.floor(s.time) % 3],
    thrill: { cheerer: 0.36, meddler: 0.33, doodle: 0.33, check: 0.33, feat: 0.6, boss: 0.3, win: 1 },
    letters: {
      N: ['fine', {}], Q: ['cheerer', {}], c: ['cloud', {}], S: ['shelter', {}], Y: ['umbrella', {}], k: ['leak', {}], L: ['gloom', {}], E: ['friend', {}], D: ['doodle', {}], B: ['boss', {}],
    },
    foes(a) { return foesOf = foes(a); },
    begin(s) {
      Object.assign(s, { pools: [], wet: false, swim: 0, resting: true, breath: BREATH, cloud: 0 }); let left = 0;
      for (const sec of Manga.Sadness.sections) { for (const [a, b, low, high = low] of sec.pools || []) s.pools.push({ x0: (left + a) * 16, x1: (left + b + 1) * 16, y: low, to: low, low, high }); left += sec.rows[0].length; }
    },
    tick(s, dt, pad) {
      const h = s.hero; s.cloud = Math.max(0, s.cloud - dt);
      if (s.cloud > 0 && h.jumping && h.vy < -225) h.vy = -225;         // soaked
      swim(s, dt, pad);
    },
    // Rain on gray paper, with what's left of Joy washing off the first of it
    page(g, s) {
      const cam = Math.round(s.cam), t = s.time; rect(g, SKY, 0, 0, 256, 224);
      if (cam < 400) { g.save(); for (const [x, y, r, c] of JOY) { const run = Math.min(150, t * 5); g.globalAlpha = 0.34 * Math.max(0, 1 - run / 150); disc(g, c, x - cam, y + run * 0.5, r); for (let i = -2; i <= 2; i++) rect(g, c, x - cam + i * r * 0.36, y + run * 0.5, 5, r + run * (0.5 + (i * i + x) % 3 * 0.2)); } g.restore(); }
      const quiet = s.calm ? 22 : 46; for (let i = 0; i < quiet; i++) { const u = Math.abs(Math.sin(i * 12.9) * 4375.5) % 1, v = Math.abs(Math.sin(i * 78.2) * 4375.5) % 1, x = ((u * 270 - cam * 0.5 - t * 26) % 270 + 270) % 270, y = (v * 240 + t * (200 + u * 60)) % 240 - 8; line(g, RAIN, x, y, x - 2, y + 8); }
      g.save(); g.globalAlpha = 0.34; for (const p of s.pools) { const x = p.x0 - cam; if (x < 256 && p.x1 > cam && p.y < 208) rect(g, BLUE, Math.max(0, x), p.y, Math.min(256, p.x1 - cam) - Math.max(0, x), 224 - p.y); } g.restore();
    },
    over(g, s, { bar }) {
      const cam = Math.round(s.cam);
      for (const p of s.pools) {
        const x = Math.max(0, p.x0 - cam), to = Math.min(256, p.x1 - cam); if (to <= x || p.y >= 206) continue;
        g.save(); g.globalAlpha = 0.2; rect(g, BLUE, x, p.y, to - x, 224 - p.y); g.restore(); wave(g, x, to, p.y, s.time);
      }
      if (s.breath < BREATH - 0.2) for (let i = 0; i < BREATH; i++) { disc(g, INK, 11 + i * 8, 24, 3.4); disc(g, i < s.breath ? '#dff0ff' : '#4a4852', 11 + i * 8, 24, 2.2); }
      const boss = s.foes.find(f => f.kind === 'boss'); if (boss && s.locked && boss.hp > 0) bar(g, 217, boss.hp, TEARS, PALE);
    },
    sections: [],                                                      // sadness-map.js
  };
})();
