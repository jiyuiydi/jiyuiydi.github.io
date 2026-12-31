'use strict';
// Fear. It's bigger from far away: back off and it grows, walk at it and it shrinks. The opposite of Anger, which rewards waiting. (Design: fear.md)
//
//   H  shade: huge until you walk at it, then a mouse. shots go through     h  one that waits until you've gone past, and follows
//   d  cold sweat, dripping from a ceiling. the longer you wait near it, the faster it drips
//   A  a wardrobe with a coat in it, and O one with a doodle. shoot to look inside. walk past without looking and hands come out
//   F  fainter: his ghost floats out over the gap and back, and can be ridden. shoot him and he wakes up, for a while
//   B  the boss      and from stage.js: u  floor that isn't drawn yet, D  the doodle
Manga.Fear = (() => {
  const { INK, PAPER, RED, Ink } = Manga, { rect, disc, line } = Ink;
  const DARK = '#24222e', BLACK = '#0b0a12', VIOLET = '#8a6ad0', PALE = '#c9b8ea', DROP = '#7fc4f0', LAMPS = 5, STAY = 1.6;

  // The black shape, by its size: 1 fills most of the page. x and feet are the middle of the bottom, look is which way its eyes go
  function shape(g, x, feet, size, look, time) {
    const R = 10 + 52 * size, cy = feet - R * 1.35;
    disc(g, BLACK, x, cy, R); for (const k of [-1, 1]) disc(g, BLACK, x + k * R * 0.72, cy - R * 0.85, R * 0.42);
    for (let j = 0; j < R * 1.35; j += 2) for (let i = -4; i <= 4; i++) if (j < R * (1.35 - Math.abs(i % 2) * 0.16)) rect(g, BLACK, x + i * R * 0.22 - R * 0.14 + Math.sin(j * 0.12 + i + time * 3) * 3 * size, cy + j, R * 0.3, 2);
    for (const k of [-1, 1]) { disc(g, '#fff', x + k * R * 0.36 + look * R * 0.07, cy - R * 0.15, R * 0.2); disc(g, RED, x + k * R * 0.36 + look * R * 0.13, cy - R * 0.12, R * 0.08); }
    const deep = R * 0.24;
    for (let i = -4; i <= 4; i++) for (let j = 0; j < deep; j++) { const w = Math.max(1, R * 0.14 * (1 - j / deep)); rect(g, '#fff', x + i * R * 0.15 + look * R * 0.07 - w / 2, cy + R * 0.3 + j, w, 1); }
  }
  const drip = (g, x, y, r) => { disc(g, INK, x, y, r + 1); rect(g, INK, x - 1, y - r - 3, 3, 4); disc(g, DROP, x, y, r); rect(g, DROP, x, y - r - 2, 1, 3); if (r > 1) rect(g, '#fff', x - 1, y - 1, 1, 1); };
  const say = (g, text, x, y) => { const w = Font.width(text) + 8; rect(g, INK, x - w / 2 - 1, y - 1, w + 2, 13); rect(g, '#fff', x - w / 2, y, w, 11); Font.draw(g, text, x, y + 3, INK, 1, 0.5); };
  const crate = (g, x, floor) => { rect(g, INK, x - 12, floor - 22, 24, 22); rect(g, '#c9a878', x - 10, floor - 20, 20, 18); line(g, INK, x - 10, floor - 20, x + 9, floor - 3); line(g, INK, x + 9, floor - 20, x - 10, floor - 3); };

  function foes(api) {
    const { T, H, arena, add, mark, solidAt, boxHits, random } = api;
    const gapTo = f => api.hero.x + 5 - f.x - f.w / 2;                // how far away he is, and on which side
    const FLOOR = 12 * T, CRATES = [3.5, 8, 12.5].map(n => arena + n * T);

    return {
      shade: {
        size: [70, 106],
        start(f) { f.k = 1; },
        update(f, dt) {
          const h = api.hero, gap = gapTo(f), feet = f.y + f.h, side = Math.sign(gap) || 1;
          if (f.lurk) { if (gap > 70 && h.ground) { f.lurk = false; f.after = true; f.k = 0.15; mark('...', f.x + f.w / 2, feet - 40, 2); Sound.tone(90, 60, 0.5, 0.05); } return; }
          const seen = Math.abs(gap) < (f.after ? 300 : 130) && Math.abs(h.y + h.h - feet) < 70, facing = seen && h.vx * gap < 0 && Math.abs(h.vx) > 20;
          let x = f.x + f.w / 2;
          f.k = Math.min(1, f.k + (facing ? -dt / 0.9 : dt / 1.2));
          if (f.k <= 0) { f.dead = true; mark('EEP', x, feet - 14); Sound.tone(1400, 2200, 0.08, 0.03); add('mouse', x, feet, { face: -side }); return; }
          if (seen && !facing) { const to = x + side * (f.after ? 58 : 40) * dt; if (solidAt(to + side * 6, feet + 2) && !solidAt(to + side * 6, feet - 8)) x = to; }
          f.w = 14 + 56 * f.k; f.h = 16 + 90 * f.k; f.x = x - f.w / 2; f.y = feet - f.h;
        },
        touch: f => f.lurk || f.k < 0.25 ? 0 : f.k > 0.6 ? 2 : 1,
        behind(g, f) { if (!f.lurk) shape(g, f.x + f.w / 2, f.y + f.h, f.k, Math.sign(gapTo(f)), f.t); },
        draw() { },
      },

      mouse: {
        size: [12, 12],
        update(f, dt) { f.x += f.face * 70 * dt; if (f.t > 1.6 || boxHits({ ...f, h: 10 }) || !solidAt(f.x + 6, f.y + 14)) f.dead = true; },
        touch: () => 0,
        draw(g, f) {
          const x = f.x + 6, y = f.y + 12, k = f.face, s = Math.floor(f.t * 16) % 2;
          line(g, INK, x - k * 5, y - 2, x - k * 11, y - 5 - s, 2); disc(g, INK, x, y - 5, 5); disc(g, '#8f86a8', x, y - 5, 4);
          for (const q of [-4, 4]) { disc(g, INK, x + q, y - 10, 3); disc(g, '#e9a9bd', x + q, y - 10, 1.5); }
          for (const q of [-3, 1]) { rect(g, '#fff', x + q, y - 7, 2, 3); rect(g, INK, x + q + (k > 0 ? 1 : 0), y - 6, 1, 1); }
          rect(g, INK, x - 3 + s, y - 1, 2, 1); rect(g, INK, x + 2 - s, y - 1, 2, 1);
        },
      },

      sweat: {
        size: [10, 10],
        start(f) { f.y -= 6; f.rush = 0; f.t = f.home.cx / T % 3 * 0.45; },
        update(f, dt) {
          const wait = Math.abs(gapTo(f)) < 110 && Math.abs(api.hero.vx) < 20;
          f.rush = Math.max(0, Math.min(1, f.rush + (wait ? dt / 2.5 : -dt / 1.5)));
          f.full = f.t / (1.15 - 0.6 * f.rush);
          if (f.full >= 1) { f.t = f.full = 0; add('drop', f.x + 5, f.y + 12); }
        },
        touch: () => 0,
        draw(g, f) { drip(g, f.x + 5 + (f.rush > 0.5 ? Math.round(Math.sin(f.t * 60)) : 0), f.y + 3, 1 + Math.round(3 * (f.full || 0))); },
      },
      drop: {
        size: [6, 9],
        start(f) { f.vy = 60; },
        update(f, dt) { f.vy = Math.min(270, f.vy + 600 * dt); f.y += f.vy * dt; if (boxHits(f) || f.y > H) f.dead = true; },
        draw(g, f) { drip(g, f.x + 3, f.y + 5, 3); },
      },

      wardrobe: {
        size: [26, 40],
        start(f) { f.hp = 2; },
        touch: () => 0,
        update(f) {
          if (!f.done && gapTo(f) > 18) { f.done = true; const y = f.y + f.h; add('hands', f.x + f.w, y - 8, { from: f.x + f.w }); mark('CREEEAK', f.x + 13, f.y); Sound.tone(120, 400, 0.35, 0.05); }
        },
        hit(f) {
          if (f.done) return false;
          if (--f.hp) { mark('KNOCK', f.x + 13, f.y); Sound.tone(200, 160, 0.06, 0.04); return; }
          const x = f.x + 13, feet = f.y + f.h; f.dead = true;
          add('open', x, feet, { coat: !f.doodle }); if (f.doodle) add('doodle', x, feet, { here: true, vy: -150 });
          mark(f.doodle ? '!' : 'JUST A COAT', x, f.y); Sound.tone(300, 700, 0.15, 0.04);
        },
        draw(g, f) {
          const near = !f.done && Math.abs(gapTo(f)) < 90, x = f.x + (near && Math.floor(f.t * 5) % 3 === 0 ? Math.round(Math.sin(f.t * 60)) : 0), { y, h } = f;
          rect(g, INK, x, y, 26, h); rect(g, '#8a6a4c', x + 2, y + 2, 22, h - 4); rect(g, '#6f5238', x + 4, y + 5, 7, h - 11); rect(g, '#6f5238', x + 15, y + 5, 7, h - 11); rect(g, INK, x + 12, y + 2, 2, h - 4);
          rect(g, '#ffcf5a', x + 9, y + 20, 2, 3); rect(g, '#ffcf5a', x + 15, y + 20, 2, 3);
          if (near) { rect(g, '#fff', x + 12, y + 11, 1, 2); rect(g, '#fff', x + 13, y + 11, 1, 2); }      // something is looking out through the crack
        },
      },
      open: {
        size: [26, 40], touch: () => 0,
        draw(g, f) {
          const { x, y, h } = f;
          rect(g, INK, x - 8, y, 42, h); rect(g, '#8a6a4c', x - 6, y + 2, 7, h - 4); rect(g, '#8a6a4c', x + 25, y + 2, 7, h - 4); rect(g, '#3a2c22', x + 3, y + 2, 20, h - 4);
          if (f.coat) { rect(g, '#b9b6ac', x + 4, y + 6, 18, 1); rect(g, '#b8863c', x + 8, y + 9, 10, 20); rect(g, '#b8863c', x + 6, y + 10, 3, 14); rect(g, '#b8863c', x + 17, y + 10, 3, 14); rect(g, INK, x + 12, y + 11, 1, 18); }
        },
      },
      hands: {                                                        // they reach out along the floor behind him, and go back in
        size: [2, 12],
        update(f) { const t = f.t - 0.25, out = Math.max(0, Math.min(76, t < 0.7 ? t * 150 : 76 - (t - 0.7) * 120)); f.w = 2 + out; f.x = f.from; if (t > 1.4) f.dead = true; },
        touch: f => f.t < 0.3 ? 0 : 1,
        draw(g, f) {
          for (const [dy, short] of [[1, 0], [8, 9]]) {
            const to = f.x + Math.max(3, f.w - short), y = f.y + dy + Math.round(Math.sin(f.t * 20 + dy));
            rect(g, INK, f.x, y - 1, to - f.x, 5); rect(g, PALE, f.x, y, to - f.x, 3); disc(g, INK, to, y + 1, 5); disc(g, PALE, to, y + 1, 3.5);
            for (const q of [-3, 0, 3]) { rect(g, INK, to + 2, y + q, 6, 3); rect(g, PALE, to + 2, y + q + 1, 5, 1); }
          }
        },
      },

      fainter: {
        size: [22, 16],
        start(f) { f.awake = 0; f.ghost = add('ghost', f.home.cx, f.home.feet, { man: f.id, far: f.far }).id; },
        update(f, dt) {
          if (f.awake <= 0) return;
          if ((f.awake -= dt) <= 0) { mark('EEK!', f.x + 11, f.y); Sound.tone(900, 300, 0.3, 0.04); f.ghost = add('ghost', f.home.cx, f.home.feet, { man: f.id, far: f.far }).id; }
        },
        touch: () => 0,
        hit(f) { if (f.awake > 0) return false; f.awake = 3; const o = api.byId(f.ghost); if (o) { o.dead = true; mark('POOF', o.x + 20, o.y); } mark('HUH? WHO?', f.x + 11, f.y); Sound.tone(300, 600, 0.12, 0.04); },
        draw(g, f) {
          const x = f.x, y = f.y + f.h, up = f.awake > 0;
          rect(g, INK, x + 8, y - 7, 14, 7); rect(g, '#6a86b8', x + 9, y - 6, 9, 5); rect(g, INK, x + 18, y - 4, 4, 4);       // legs straight out
          rect(g, INK, x + 1, y - 13, 10, 13); rect(g, '#b9b6ac', x + 2, y - 12, 8, 11);
          disc(g, INK, x + 5, y - 17, 6.5); disc(g, up ? '#fff' : '#cfe0f0', x + 5, y - 17, 5); rect(g, INK, x, y - 24, 10, 3);
          if (up) { rect(g, INK, x + 4, y - 19, 2, 3); rect(g, INK, x + 8, y - 19, 2, 3); rect(g, INK, x + 5, y - 14, 4, 1); }
          else { for (const q of [3, 7]) { line(g, INK, x + q, y - 19, x + q + 2, y - 17); line(g, INK, x + q + 2, y - 19, x + q, y - 17); } rect(g, INK, x + 5, y - 15, 4, 4); }
        },
      },
      ghost: {
        size: [40, 18], ride: true,
        start(f) { f.y -= 1; f.x0 = f.x; f.y0 = f.y; f.x += 48; },
        update(f) {                                                   // out, a pause, back, a pause
          const run = (f.far - 48) / 50, t = f.t % (run * 2 + 2), off = t < 1 ? 0 : t < 1 + run ? (t - 1) * 50 : t < 2 + run ? run * 50 : (run * 2 + 2 - t) * 50;
          f.x = f.x0 + 48 + off; f.y = f.y0 + Math.round(Math.sin(f.t * 3) * 2);
        },
        touch: () => 0,
        behind(g, f) { const x = f.x0 + 16, y = f.y0 + 4; for (let i = 0; i <= 14; i++) { const k = i / 14; disc(g, i % 2 ? '#fff' : PALE, x + (f.x + 4 - x) * k, y + (f.y + 12 - y) * k + Math.sin(k * 9 + f.t * 4) * 3 * Math.sin(k * 3.1), 1 + k); } },
        draw(g, f) {
          const { x, y } = f;
          for (const [c, m] of [[INK, 0], ['#fff', 2]]) { rect(g, c, x + m, y + m, 40 - m * 2, 13 - m); for (let i = 0; i < 4; i++) disc(g, c, x + 5 + i * 10, y + 12 + Math.round(Math.sin(f.t * 6 + i)), 5 - m); }
          for (const q of [14, 24]) disc(g, INK, x + q, y + 7, 2); disc(g, INK, x + 19, y + 12, 2);
        },
      },

      // It hides behind a crate, shaking, and its shadow does the frightening. Stay beside it for a moment and a lamp comes on. It's never hurt.
      boss: {
        size: [14, 14],
        start(f) { Object.assign(f, { hp: LAMPS, mode: 'hello', at: 2, stay: 0, alone: 0, next: 1.4, k: 1 }); f.x = CRATES[2] - 7; f.y = FLOOR - 34; },
        update(f, dt) {
          const s = api.s, h = api.hero, lit = LAMPS - f.hp;
          if (!s.locked || Math.abs(s.cam - arena) > 1) { f.t = 0; return; }
          f.k += (Math.max(0, 1 - lit * 0.2 + (f.cross > 0 ? 0.2 : 0)) - f.k) * Math.min(1, dt * 4); f.cross -= dt;
          const gap = h.x + 5 - f.x - 7, close = Math.abs(gap) < 26;
          if (f.mode === 'hello') { if (f.t > 1.9) { f.mode = 'hide'; f.t = 0; } return; }
          if (f.mode === 'seen') {                                    // every lamp is on. just go and stand next to it
            const step = 130 * dt; f.y = Math.min(FLOOR - 14, f.y + 90 * dt);
            if (Math.abs(f.open - f.x) > step) { f.x += Math.sign(f.open - f.x) * step; return; }
            f.x = f.open; f.stay = close ? f.stay + dt : 0;
            if (f.stay > 0.8) { f.mode = 'done'; api.win(); }
            return;
          }
          f.alone += dt;
          if (f.mode === 'run') {
            const to = CRATES[f.at] - 7, step = 210 * dt; f.y = FLOOR - 14;
            if (Math.abs(to - f.x) <= step) { f.x = to; f.y = FLOOR - 34; f.mode = 'hide'; f.t = 0; } else f.x += Math.sign(to - f.x) * step;
          } else {
            f.stay = Math.max(0, f.stay + (close ? dt : -dt * 0.5));
            if (f.stay >= STAY) {
              f.hp--; f.stay = f.alone = 0; mark('EEP!', f.x + 7, f.y, 2); Sound.tone(700, 1500, 0.15, 0.05); Sound.tone(1200, 1200, 0.05, 0.05);
              if (f.hp <= 0) {
                f.mode = 'seen'; f.t = 0; f.open = arena + (h.x + 5 > arena + 8 * T ? 5.75 : 10.25) * T - 7;      // out between the crates, far from him
                for (const o of s.foes) if (o.kind === 'claw' || o.kind === 'tooth') o.dead = true;
                return;
              }
              bolt(f);
            }
          }
          if ((f.next -= dt) > 0) return;                              // the longer it's left alone, the worse the shadow gets
          f.next = Math.max(0.9, 1.75 - Math.min(0.85, f.alone * 0.09)); Sound.tone(70, 110, 0.35, 0.05);
          if (random() < 0.45) { const side = h.x + 5 > arena + 8 * T ? -1 : 1; add('claw', side > 0 ? arena + T + 15 : arena + 15 * T - 15, FLOOR, { face: side }); }
          else { const x = h.x + 5; for (const q of lit > 2 ? [-1, 0, 1] : [0, h.face]) { const at = x + q * 38; if (at > arena + 1.5 * T && at < arena + 14.5 * T) add('tooth', at, 58); } }
        },
        touch: () => 0,
        hit(f) {                                                       // frightening it more is no help
          if (f.mode !== 'hide') return false;
          f.stay = 0; f.cross = 2; f.next = Math.min(f.next, 0.3); mark('GO AWAY!', f.x + 7, f.y); Sound.tone(500, 900, 0.12, 0.05); bolt(f);
        },
        behind(g, f) {
          const s = api.s, lit = LAMPS - f.hp;
          for (let i = 0; i < LAMPS; i++) if (i < lit) { const x = arena + (2.2 + i * 2.9) * T; for (let j = 0; j < 148; j += 2) rect(g, '#f4e9b8', x - 3 - j * 0.16, 44 + j, 6 + j * 0.32, 2); }
          if (f.k > 0.03) shape(g, arena + 8 * T + Math.sin(f.t * 0.8) * 20, FLOOR, f.k * 0.95, Math.sign(api.hero.x - arena - 8 * T), s.time);
          for (let i = 0; i < LAMPS; i++) { const x = arena + (2.2 + i * 2.9) * T; rect(g, INK, x, 0, 1, 36); rect(g, INK, x - 5, 36, 11, 5); disc(g, i < lit ? '#ffd23f' : '#5a5668', x, 43, 3); }
        },
        draw(g, f) {
          const s = api.s, h = s.hero, gone = f.mode === 'done' ? Math.max(0, Math.min(1, (s.t - 1.4) / 1.2)) : 0;
          let x = f.x + 7, y = f.y + 7;
          const inOpen = f.mode === 'seen' || f.mode === 'done'; if (inOpen) for (const c of CRATES) crate(g, c, FLOOR);
          if (gone < 1) {
            if (gone) { for (let i = 0; i < 7; i++) { const q = Math.max(0, gone - i * 0.05); disc(g, i % 2 ? VIOLET : PALE, x + (h.x + 5 - x) * q, y + (h.y + 10 - y) * q - Math.sin(q * 3.14) * 40, 6 - i * 0.6); } }
            else {
              const calm = f.mode === 'done', shake = calm ? 0 : Math.round(Math.sin(f.t * 50));
              x += shake; disc(g, INK, x, y, 7.5); disc(g, PALE, x, y, 6); const look = Math.sign(h.x + 5 - x);
              for (const q of [-3, 3]) { disc(g, '#fff', x + q, y - 1, 2.4); rect(g, INK, x + q + (look > 0 ? 0 : -1), y - 1, 2, 2); }
              if (calm) rect(g, INK, x - 2, y + 4, 5, 1); else { rect(g, INK, x - 3, y + 4, 2, 1); rect(g, INK, x - 1, y + 3, 2, 1); rect(g, INK, x + 1, y + 4, 2, 1); }
              if (!calm) for (let i = 0; i < 3; i++) { const q = (f.t * 1.4 + i / 3) % 1; disc(g, DROP, f.x + 7 + [-10, 10, 13][i] * (0.7 + q * 0.6), f.y - 2 - Math.sin(q * 3.14) * 7 + q * 6, 1.6); }
              if (f.stay > 0 && f.mode === 'hide') { rect(g, INK, f.x - 6, f.y - 13, 26, 6); rect(g, '#ffd23f', f.x - 5, f.y - 12, 24 * f.stay / STAY, 4); }
            }
          }
          if (!inOpen) for (const c of CRATES) crate(g, c, FLOOR);
          if (f.mode === 'hello' && s.locked && f.t > 0.2) say(g, 'PLEASE DON\'T COME IN.', arena + 11 * T, FLOOR - 62);
          if (f.mode === 'seen' && f.x === f.open) say(g, '...', f.x + 7, f.y - 22);
        },
      },
      claw: {
        size: [30, 18],
        update(f, dt) { if (f.t > 0.7) f.x += f.face * 175 * dt; if (f.x < arena + T - 4 || f.x + f.w > arena + 15 * T + 4) f.dead = true; },
        touch: f => f.t > 0.7 ? 1 : 0,
        draw(g, f) {
          const wait = f.t < 0.7, x = f.x + 15 + (wait ? Math.round(Math.sin(f.t * 60)) : 0), y = f.y + 18, k = f.face;
          disc(g, '#5a5668', x - k * 5, y - 9, 10); disc(g, BLACK, x - k * 5, y - 9, 9);
          for (const q of [-15, -10, -5]) for (let i = 0; i < 11; i++) rect(g, '#fff', x + k * i + (k > 0 ? 0 : -1), y + q + i * 0.3, 2, Math.max(1, 4 - i * 0.35));
          if (wait) for (let i = 0; i < 3; i++) rect(g, RED, k > 0 ? x + 18 : x - 218, y - 4 - i * 5, 200, 1);       // where it will go
        },
      },
      tooth: {
        size: [12, 22],
        start(f) { f.vy = 0; },
        update(f, dt) { if (f.t < 0.65) return; f.vy = Math.min(330, f.vy + 1200 * dt); f.y += f.vy * dt; if (f.y + f.h > FLOOR) { f.dead = true; api.s.shake = 0.08; Sound.tone(120, 60, 0.08, 0.04); } },
        touch: f => f.t < 0.65 ? 0 : 1,
        behind(g, f) { if (f.t < 0.65) for (const q of [1, 10]) for (let y = f.y + 26; y < FLOOR; y += 6) rect(g, RED, f.x + q, y, 1, 3); },
        draw(g, f) { const x = f.x + 6 + (f.t < 0.65 ? Math.round(Math.sin(f.t * 60)) : 0); for (let j = 0; j < 22; j++) { const w = 12 * (1 - j / 23); rect(g, INK, x - w / 2 - 1, f.y + j, w + 2, 1); if (j) rect(g, '#fff', x - w / 2, f.y + j, w, 1); } },
      },
    };

    function bolt(f) {                                                 // off to whichever other crate is farther from him
      const x = api.hero.x + 5, others = [0, 1, 2].filter(i => i !== f.at);
      f.at = others.sort((a, b) => Math.abs(CRATES[b] - x) - Math.abs(CRATES[a] - x))[0]; f.mode = 'run'; f.t = 0;
    }
  }

  let dots = null;
  return {
    name: 'fear', title: 'FEAR', orders: 'YOUR ORDERS: FEEL NOTHING. CONQUER IT.', color: VIOLET, boss: LAMPS, dark: true,
    wonTitle: 'CONQUERED', wonText: 'STRANGE. IT\'S STILL DARK. YOU JUST DON\'T MIND.', lostTitle: 'STILL HERE',
    advice: s => s.locked ? 'FOLLOW THE SWEAT. THEN STAY WITH IT.' : ['IT CAN\'T HURT YOU FROM CLOSE UP.', 'WAITING MADE IT WORSE.', 'WALK AT IT.'][Math.floor(s.time) % 3],
    thrill: { shade: 0.36, wardrobe: 0.33, doodle: 0.33, check: 0.35, feat: 0.62, boss: 0.4, win: 1 },
    letters: {
      H: ['shade', {}], h: ['shade', { lurk: true }], d: ['sweat', {}], A: ['wardrobe', {}], O: ['wardrobe', { doodle: true }], F: ['fainter', { far: 212 }], D: ['doodle', {}], B: ['boss', {}],
    },
    foes,
    // White paper until he walks into the dark. From there on he is the light, and it's dimmer when he's hurt.
    page(g, s) {
      const cam = Math.round(s.cam), from = Math.max(0, 12 * 16 - cam), h = s.hero, r = 38.5 + h.hp * 2;
      if (from >= 256) return;
      if (!dots) { dots = makeCanvas(272, 224); const p = dots.getContext('2d'); p.fillStyle = '#34313f'; for (let y = 0; y < 224; y += 8) for (let x = y % 16 ? 4 : 0; x < 272; x += 8) p.fillRect(x, y, 3, 3); }
      g.save(); g.beginPath(); g.rect(from, 0, 256, 224); g.clip();
      rect(g, DARK, from, 0, 256, 224); g.drawImage(dots, -Math.round(cam * 0.4) % 16, 0);
      const x = h.x + 5 - cam, y = h.y + 8;
      disc(g, '#4b4858', x, y, r + 8); disc(g, PAPER, x, y, r);
      if (from) for (let j = 0; j < 224; j += 8) for (let i = 0; i < 8; i++) rect(g, PAPER, from, j + i, 7 - Math.abs(i * 2 - 7) + (j % 16 ? 6 : 0), 1);      // a ragged edge
      g.restore();
    },
    over(g, s, { bar }) { const boss = s.foes.find(f => f.kind === 'boss'); if (boss && s.locked) bar(g, 217, boss.hp, LAMPS, PALE); },
    sections: [],                                                      // fear-map.js
  };
})();
