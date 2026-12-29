'use strict';
// Anger. The level winds you up, and rewards you for calming down. (Research and reasons: research.md)
//
//   V  vein: shoot it and it multiplies. leave it alone while you stand near and it fades
//   S  shouter: his speech bubbles hurt from the side and underneath, but you can ride on top. they drift up
//   K  kettle head: steam burns close to him and lifts you higher up. he squats under your shots while steaming
//   R  glaring rivals, in pairs: lightning between their eyes. beat one and the other loses interest
//   C  charger: speed lines, then he runs. he breaks cracked blocks
//   s k c  the same, but they come back, because the way on needs them. s always shouts to the right
//   D  a doodle that turns up from nowhere with health      B  the boss
Manga.Anger = (() => {
  const { INK, PAPER, RED, Ink } = Manga, { rect, disc, line, vein } = Ink;

  function foes(api) {
    const { T, H, arena, add, kill, mark, hurt, tile, solidAt, boxHits, overlap, random } = api;
    const near = (f, d) => Math.abs(api.hero.x + 5 - f.x - f.w / 2) < d;
    const flash = f => f.sore > 0 && Math.floor(f.sore * 30) % 2;
    const wound = f => { f.hp--; f.sore = 0.25; Sound.tone(700, 500, 0.06, 0.03); if (f.hp <= 0) kill(f); };
    const eyes = (g, x, y, face, c = INK) => { line(g, c, x - 4, y - 3, x - 1, y - 1, 2); line(g, c, x + 5, y - 3, x + 2, y - 1, 2); rect(g, c, x - 3 + face, y + 1, 2, 2); rect(g, c, x + 2 + face, y + 1, 2, 2); };

    return {
      vein: {
        size: [12, 12],
        start(f) { f.y -= 2; f.calm = f.calm || 3.5; },
        update(f, dt) { f.sore -= dt; if (near(f, 112) && (f.calm -= dt) <= 0) f.dead = true; },
        hit(f) {
          const s = api.s, cx = Math.floor((f.x + 6) / T), cy = Math.floor((f.y + 6) / T);
          for (const v of s.foes) if (v.kind === 'vein' && Math.hypot(v.x - f.x, v.y - f.y) < 80) { v.calm = 3.5; v.sore = 0.4; }
          const taken = new Set(s.foes.filter(v => v.kind === 'vein' && !v.dead).map(v => Math.floor((v.x + 6) / T) + ',' + Math.floor((v.y + 6) / T)));
          let more = 2;
          for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
            if (!more || tile(cx + dx, cy + dy) !== 'w' || taken.has((cx + dx) + ',' + (cy + dy))) continue;
            add('vein', (cx + dx) * T + 8, (cy + dy + 1) * T, { sore: 0.4 }); more--;
          }
          mark('GRR', f.x + 6, f.y, 1, RED); Sound.tone(120, 180, 0.15, 0.05);
        },
        draw(g, f) {
          const fade = Math.min(1, f.calm / 1.5), r = 3 + 3 * fade + (Math.sin(f.t * (f.sore > 0 ? 30 : 7)) > 0.3 ? 1 : 0);
          if (fade < 0.4 && Math.floor(f.t * 12) % 2) return;
          if (f.sore > 0) disc(g, '#fff', f.x + 6, f.y + 6, r + 2);
          vein(g, RED, f.x + 6, f.y + 6, r);
        },
      },

      shouter: {
        size: [14, 24],
        start(f) { f.hp = 2; f.face = f.right ? 1 : -1; f.t = 0.7; },
        update(f, dt) {
          f.sore -= dt;
          if (!f.right && f.t < 1.6) f.face = api.hero.x > f.x ? 1 : -1;
          if (f.t < 2.1) return;
          f.t = 0;
          const words = ['HEY!', 'YOU!', 'OUT!', 'BAH!'], b = add('bubble', f.x + 7 + f.face * 32, f.y + 15, { face: f.face, word: words[Math.floor(random() * 4)] });
          if (boxHits(b)) b.dead = true;
          Sound.tone(150, 90, 0.3, 0.05);
        },
        hit: wound,
        draw(g, f) {
          const x = f.x + 7, y = f.y, open = f.t < 0.35, ready = f.t > 1.6, k = f.face, skin = flash(f) ? RED : '#fff', puff = ready ? 2 : 0;
          rect(g, INK, x - 7 - puff, y + 11, 14 + puff * 2, 13); rect(g, '#b9b6ac', x - 6 - puff, y + 12, 12 + puff * 2, 9); rect(g, PAPER, x - 1, y + 21, 2, 3);
          disc(g, INK, x, y + 6, 7); disc(g, skin, x, y + 6, 6);
          rect(g, INK, x - k * 7, y + 3, 3, 5); eyes(g, x + k, y + 4, k);
          if (open) { rect(g, INK, x + k * 3 - 2, y + 8, 5, 5); rect(g, RED, x + k * 3 - 1, y + 10, 3, 2); } else { rect(g, INK, x + k - 4, y + 8, 9, 2); rect(g, '#fff', x + k - 3, y + 8, 7, 1); }
          line(g, INK, x + k * 9, y + 13, x + k * 9, y + 23, 2);
        },
      },

      bubble: {
        size: [46, 16], ride: true,
        update(f, dt) { f.x += f.face * 42 * dt; if (f.t > 1.2) f.y -= 20 * dt; if (f.t > 6 || boxHits(f) || f.y < -30) { f.dead = true; mark('POP', f.x + 23, f.y); } },
        hit() { Sound.tone(300, 200, 0.05, 0.03); },
        draw(g, f) {
          if (f.t > 5.3 && Math.floor(f.t * 14) % 2) return;
          const { x, y, w, h } = f;
          for (let i = 0; i < 6; i++) { line(g, INK, x + 5 + i * 7, y + h - 3, x + 2 + i * 8, y + h + 3, 2); }
          for (const k of [0, 1, 2]) { line(g, INK, x + 4, y + 4 + k * 4, x - 4, y + 2 + k * 6, 2); line(g, INK, x + w - 5, y + 4 + k * 4, x + w + 3, y + 2 + k * 6, 2); }
          rect(g, INK, x, y, w, h); rect(g, '#fff', x + 2, y + 2, w - 4, h - 4);
          Font.draw(g, f.word, x + w / 2, y + 3, INK, 2, 0.5);
        },
      },

      kettle: {
        size: [16, 20],
        start(f) { f.hp = 3; f.t = 0.3; },
        update(f, dt) {
          f.sore -= dt;
          const on = f.t > 1.7 && f.t < 4, feet = f.y + f.h;
          if (f.t >= 4) f.t = 0;
          f.h = on ? 9 : 20; f.y = feet - f.h; f.steam = on;          // squatting, so shots at chest height go over him
          if (!on) return;
          let top = feet - 20;
          while (top > feet - 170 && !solidAt(f.x + 8, top - 1)) top--;
          f.top = top;
          const h = api.hero, inside = h.x < f.x + 15 && h.x + h.w > f.x + 1 && h.y + h.h > top && h.y < feet - 9;
          if (!inside) return;
          if (h.y + h.h > feet - 46) hurt(1, f.x + 8); else if (h.stun <= 0) h.vy = Math.max(-125, h.vy - 2200 * dt);
        },
        hit: wound,
        behind(g, f) {
          if (!f.steam) return;
          const feet = f.y + f.h;
          for (let i = 0; i < 16; i++) {
            const k = (i / 16 + f.t * 0.9) % 1, y = feet - 14 - k * (feet - 14 - f.top), hot = y > feet - 46, r = 3 + k * 5;
            disc(g, hot ? RED : '#cfcabb', f.x + 8 + Math.sin(i * 2.4 + f.t * 6) * (2 + k * 4), y, r); disc(g, hot ? '#ffb0a4' : '#fff', f.x + 7 + Math.sin(i * 2.4 + f.t * 6) * (2 + k * 4), y - 1, r - 1.5);
          }
        },
        draw(g, f) {
          const x = f.x + 8, feet = f.y + f.h, shake = f.t > 1.2 && f.t <= 1.7 ? Math.round(Math.sin(f.t * 70)) : 0, c = flash(f) ? RED : f.t > 1.2 ? '#f0a79c' : '#fff';
          if (f.steam) { rect(g, INK, x - 9, feet - 9, 18, 9); rect(g, RED, x - 7, feet - 7, 14, 5); eyes(g, x, feet - 5, 0, '#fff'); return; }
          disc(g, INK, x + shake, feet - 9, 8.5); disc(g, c, x + shake, feet - 9, 7); rect(g, INK, x - 7, feet - 2, 14, 2);
          rect(g, INK, x - 6 + shake, feet - 18, 12, 3); rect(g, INK, x - 2 + shake, feet - 21, 4, 3); line(g, INK, x + 7 + shake, feet - 10, x + 11 + shake, feet - 14, 3);
          eyes(g, x + shake, feet - 9, 0); rect(g, INK, x - 3 + shake, feet - 4, 6, 1);
        },
      },

      rival: {
        size: [14, 22],
        start(f) { f.hp = 3; },
        link(f) {                                                     // pairs up from left to right
          if (f.pair) return;
          const other = api.s.foes.filter(o => o.kind === 'rival' && !o.pair && o.id !== f.id && o.x > f.x).sort((a, b) => a.x - b.x)[0];
          if (other) { f.pair = other.id; other.pair = f.id; f.face = 1; other.face = -1; }
        },
        update(f, dt) {
          f.sore -= dt;
          const other = api.byId(f.pair);
          if (!other) {
            f.lost = (f.lost || 0) + dt;
            if (f.lost > 1) { f.face = -Math.sign(f.face) || 1; if (!f.off) f.off = f.face; f.face = f.off; f.x += f.off * 30 * dt; }
            if (f.lost > 3) f.dead = true;
            return;
          }
          if (f.face < 0) return;
          const beam = { x: f.x + f.w, y: f.y + 4, w: other.x - f.x - f.w, h: 4 };
          if (overlap(api.hero, beam)) hurt(1);
        },
        touch: f => f.lost ? 0 : 1,
        hit(f) { if (f.lost) return false; wound(f); },
        behind(g, f) {
          const other = api.byId(f.pair);
          if (!other || f.face < 0) return;
          let x = f.x + f.w, y = f.y + 6;
          for (let i = 1; x < other.x; i++) {
            const nx = Math.min(other.x, x + 9), ny = nx >= other.x ? other.y + 6 : f.y + 6 + Math.round(Math.sin(i * 12.9 + Math.floor(f.t * 18) * 7) * 5);
            line(g, INK, x, y, nx, ny, 4); line(g, '#ffd23f', x, y, nx, ny, 2); x = nx; y = ny;
          }
        },
        draw(g, f) {
          const x = f.x + 7, y = f.y, k = f.face, c = flash(f) ? RED : '#fff';
          if (f.lost > 2.4 && Math.floor(f.t * 14) % 2) return;
          rect(g, INK, x - 6, y + 10, 12, 9); rect(g, k > 0 ? '#8d8a80' : '#e9e4d2', x - 5, y + 11, 10, 7);
          const step = f.lost > 1 ? Math.round(Math.sin(f.t * 12) * 2) : 0; rect(g, INK, x - 5 + step, y + 18, 4, 4); rect(g, INK, x + 1 - step, y + 18, 4, 4);
          disc(g, INK, x, y + 5, 6.5); disc(g, c, x, y + 5, 5);
          for (let i = -2; i <= 2; i++) line(g, INK, x + i * 3, y - 1, x + i * 3 - k * 2, y - 5 + Math.abs(i), 2);
          if (f.lost) { rect(g, INK, x - 3, y + 4, 2, 2); rect(g, INK, x + 2, y + 4, 2, 2); if (f.lost < 1.6) Font.draw(g, '?', x, y - 18, INK, 2, 0.5); } else { eyes(g, x + k, y + 4, k); }
        },
      },

      charger: {
        size: [20, 18],
        start(f) { f.hp = 2; f.mode = 'wait'; f.face = -1; f.vy = 0; },
        update(f, dt) {
          f.sore -= dt;
          const h = api.hero, go = mode => { f.mode = mode; f.t = 0; };
          f.vy = Math.min(320, f.vy + 900 * dt); f.y += f.vy * dt;
          const floor = boxHits(f);
          if (floor) { f.y = floor[1] * T - f.h; f.vy = 0; }
          if (f.y > H + 20) { if (f.again) f.gone = 2; else f.dead = true; return; }
          if (f.mode === 'wait') { f.face = h.x > f.x ? 1 : -1; if (near(f, 125) && Math.abs(h.y + h.h - f.y - f.h) < 40 && f.t > 0.3) { go('aim'); Sound.tone(200, 800, 0.5, 0.03); } }
          else if (f.mode === 'aim') { if (f.t > 0.8) { go('run'); mark('ZOOM', f.x + 10, f.y); } }
          else if (f.mode === 'run') {
            f.x += f.face * 230 * dt;
            const wall = boxHits(f);
            if (wall && tile(...wall) === 'X') {
              for (let y = 0; y < 14; y++) if (tile(wall[0], y) === 'X') { api.setTile(wall[0], y, ' '); mark('CRACK', wall[0] * T + 8, y * T + 8); }
              api.s.shake = 0.3; Sound.hiss(0.3, 0.1);
            } else if (wall) { f.x = f.face > 0 ? wall[0] * T - f.w : (wall[0] + 1) * T; go('dizzy'); api.s.shake = 0.15; mark('BONK', f.x + 10, f.y); Sound.tone(100, 50, 0.2, 0.08); }
            else if (f.t > 1.6) go('dizzy');
          } else if (f.t > 1.6) go('wait');
        },
        touch: f => f.mode === 'run' ? 2 : 1,
        hit(f) { if (f.mode === 'run') { mark('TINK', f.x + 10, f.y); return; } wound(f); },
        behind(g, f) {
          if (f.mode !== 'aim' && f.mode !== 'run') return;           // the lines show his path before he runs it
          const from = f.x + 10, far = f.mode === 'aim' ? Math.min(1, f.t / 0.4) * 230 : 60, k = f.mode === 'aim' ? f.face : -f.face;
          for (let i = 0; i < 5; i++) rect(g, f.mode === 'aim' ? RED : INK, k > 0 ? from : from - far, f.y + 2 + i * 4 + (Math.floor(f.t * 20) + i) % 2, far, 1);
        },
        draw(g, f) {
          const x = f.x + 10, y = f.y, k = f.face, c = flash(f) ? RED : f.mode === 'aim' || f.mode === 'run' ? '#f0a79c' : '#fff', lean = f.mode === 'run' ? k * 3 : 0;
          const legs = f.mode === 'run' ? Math.round(Math.sin(f.t * 40) * 5) : 0;
          rect(g, INK, x - 6 + legs, y + 13, 5, 5); rect(g, INK, x + 1 - legs, y + 13, 5, 5);
          disc(g, INK, x + lean, y + 8, 8.5); disc(g, c, x + lean, y + 8, 7);
          line(g, INK, x + lean + k * 5, y + 3, x + lean + k * 12, y - 1, 3); line(g, INK, x + lean - k * 2, y + 1, x + lean + k * 3, y - 6, 3);
          if (f.mode === 'dizzy') { for (const e of [-3, 4]) { line(g, INK, x + e - 2, y + 5, x + e + 1, y + 8); line(g, INK, x + e + 1, y + 5, x + e - 2, y + 8); } Font.draw(g, '?!', x + Math.sin(f.t * 8) * 6, y - 12, INK, 1, 0.5); } else eyes(g, x + lean + k * 2, y + 7, k);
        },
      },

      doodle: {
        size: [18, 16],
        start(f) { f.stay = f.y; },
        update(f, dt) {
          if (!f.here) { if (near(f, 40)) { f.here = true; f.y = -20; f.vy = 0; f.t = 0; Sound.tone(500, 1500, 0.3, 0.04); } return; }
          f.vy += 600 * dt; f.y += f.vy * dt;
          if (f.y > f.stay) { f.y = f.stay; f.vy = f.vy > 60 ? -f.vy * 0.5 : 0; }
          if (overlap(f, api.hero)) { api.hero.hp = Math.min(10, api.hero.hp + 5); f.dead = true; mark('PLOP!', f.x + 9, f.y, 2, '#d9608f'); Sound.tone(600, 1200, 0.2, 0.05); }
        },
        touch: () => 0,
        draw(g, f) {                                                  // our own scribble: a dumpling on chicken legs
          if (!f.here) return;
          const x = f.x + 9, y = f.y, w = Math.round(Math.sin(f.t * 10)), P = '#f5a3c4';
          line(g, INK, x - 3, y + 11, x - 4 + w, y + 15); line(g, INK, x + 3, y + 11, x + 4 + w, y + 15); rect(g, INK, x - 7 + w, y + 15, 4, 1); rect(g, INK, x + 4 + w, y + 15, 4, 1);
          disc(g, INK, x, y + 6, 7); disc(g, P, x, y + 6, 6); disc(g, INK, x + w, y - 1, 3); disc(g, P, x + w, y - 1, 2);
          rect(g, INK, x - 3, y + 4, 1, 3); rect(g, INK, x + 3, y + 4, 1, 3); rect(g, '#fff', x - 2, y + 9, 5, 1);
        },
      },

      dust: {
        size: [12, 12],
        update(f, dt) { f.x += f.face * 105 * dt; if (boxHits({ x: f.x, y: f.y, w: f.w, h: f.h - 1 })) f.dead = true; },
        draw(g, f) { const r = 6 + Math.sin(f.t * 25); disc(g, INK, f.x + 6, f.y + 7, r); disc(g, '#e9e4d2', f.x + 6, f.y + 7, r - 2); },
      },

      // Small and polite when calm, and only then can he be hurt. Every hit feeds his rage, which is his size, speed and choice of attack.
      boss: {
        size: [16, 22],
        start(f) { Object.assign(f, { hp: 6, rage: 0, calm: 0, since: 9, vy: 0, vx: 0, mode: 'hello', wait: 1, face: -1, x: f.x + 50 }); },
        update(f, dt) {
          const s = api.s, h = api.hero, floor = 12 * T;
          if (!s.locked || Math.abs(s.cam - arena) > 1) { f.t = 0; return; }
          f.sore -= dt; f.since += dt;
          if (f.mode === 'hello') { if (f.t > 1.6) { f.mode = 'idle'; f.t = 0; } return; }
          if (f.since > 1.1) f.rage = Math.max(0, f.rage - 0.95 * dt);
          const k = 1 + f.rage * 0.2, mid = f.x + f.w / 2, feet = f.y + f.h;   // grow from the feet
          f.w = 16 * k; f.h = 22 * k; f.x = mid - f.w / 2; f.y = feet - f.h;
          const gap = h.x + 5 - mid, land = f.vy > 0;
          f.vy = Math.min(400, f.vy + 900 * dt); f.y += f.vy * dt; f.x += f.vx * dt;
          f.x = Math.max(arena + T, Math.min(arena + 15 * T - f.w, f.x));
          const down = f.y + f.h >= floor;
          if (down) {
            f.y = floor - f.h;
            if (land && f.mode === 'jump') {
              if (f.rage > 2.5) { add('dust', f.x, floor, { face: -1 }); add('dust', f.x + f.w, floor, { face: 1 }); s.shake = 0.1 + f.rage * 0.02; Sound.tone(90, 40, 0.25, 0.08); }
              f.mode = 'idle'; f.t = 0; f.vx = 0;
            }
            f.vy = 0;
          }
          if (f.rage < 1 && down) {                                   // composed again
            if (f.mode !== 'calm') { f.mode = 'calm'; f.calm = 0; f.vx = 0; mark('AHEM', mid, f.y); }
            f.face = Math.sign(gap) || 1;
            if ((f.calm += dt) > 3.6) { f.rage = 3.6; f.since = 0; f.mode = 'idle'; f.t = 0; mark('AND ANOTHER THING!', mid, f.y - 14, 1, RED); }
            return;
          }
          if (f.mode === 'calm') { f.mode = 'idle'; f.t = 0; }
          if (f.mode === 'idle') {
            f.vx = 0; f.face = Math.sign(gap) || 1;
            if (f.t < 0.95 - f.rage * 0.08) return;
            f.t = 0;
            const pick = random();
            if (f.rage < 4.2 && pick < 0.35) { f.mode = 'shout'; }
            else if (f.rage < 4.2 && pick < 0.6 && Math.abs(gap) > 60) { f.mode = 'aim'; Sound.tone(200, 800, 0.4, 0.03); }
            else { f.mode = 'jump'; f.vy = -(330 + f.rage * 14); f.vx = Math.max(-170, Math.min(170, gap / (-2 * f.vy / 900))); }
          } else if (f.mode === 'shout') {
            if (f.t > 0.35 && !f.said) { f.said = true; const b = add('bubble', mid + f.face * (f.w / 2 + 24), floor - 6, { face: f.face, word: ['NO!', 'WHY!', 'GRR!'][Math.floor(random() * 3)] }); if (boxHits(b)) b.dead = true; Sound.tone(150, 80, 0.3, 0.06); }
            if (f.t > 0.7) { f.mode = 'idle'; f.t = 0; f.said = false; }
          } else if (f.mode === 'aim') { if (f.t > 0.6) { f.mode = 'run'; f.t = 0; f.vx = f.face * 200; } }
          else if (f.mode === 'run' && (f.t > 0.9 || f.x <= arena + T + 1 || f.x + f.w >= arena + 15 * T - 1)) { f.mode = 'idle'; f.t = 0; f.vx = 0; }
        },
        touch: f => f.mode === 'hello' || f.mode === 'calm' ? 0 : f.rage > 5 ? 2 : 1,
        hit(f) {
          if (f.mode === 'hello') return;
          f.since = 0; f.sore = 0.3;
          if (f.mode === 'calm') {
            f.hp--; f.mode = 'idle'; f.t = 0; mark('OW!', f.x + f.w / 2, f.y, 2); Sound.tone(800, 200, 0.2, 0.07);
            if (f.hp <= 0) { f.rage = 0; f.mode = 'done'; f.vx = 0; const feet = f.y + f.h; f.w = 16; f.h = 22; f.y = feet - 22; for (const o of api.s.foes) if (o.kind === 'dust' || o.kind === 'bubble') o.dead = true; api.win(); return; }
            f.rage = 2.6 + (6 - f.hp) * 0.4;
          } else { f.rage = Math.min(10, f.rage + 1); mark('GRR', f.x + f.w / 2, f.y, 1, RED); Sound.tone(110 + f.rage * 12, 200, 0.12, 0.05); }
        },
        behind(g, f) {
          if (f.mode === 'aim' || f.mode === 'run') for (let i = 0; i < 6; i++) rect(g, f.mode === 'aim' ? RED : INK, (f.mode === 'aim') === f.face > 0 ? f.x + f.w / 2 : f.x + f.w / 2 - 200, f.y + 3 + i * f.h / 6, 200, 1);
          if (f.rage > 5) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + f.t, x = f.x + f.w / 2 + Math.cos(a) * f.w * 0.55; disc(g, i % 2 ? RED : '#ffb400', x, f.y + f.h * 0.3 + Math.sin(a) * f.h * 0.35 - (f.t * 60 + i * 9) % 18, 5); }
        },
        draw(g, f) {
          const s = api.s, k = f.w / 16, feet = f.y + f.h;
          let x = f.x + f.w / 2;
          if (f.mode === 'done') {                                    // he goes home, to the hero
            const h = s.hero, t = Math.max(0, Math.min(1, (s.t - 1.4) / 1.2));
            if (t >= 1) return;
            if (t > 0) { for (let i = 0; i < 7; i++) { const q = Math.max(0, t - i * 0.05); disc(g, i % 2 ? RED : '#ffb400', x + (h.x + 5 - x) * q, feet - 11 + (h.y + 10 - feet + 11) * q - Math.sin(q * 3.14) * 40, 6 - i * 0.6); } return; }
          }
          const nice = f.mode === 'hello' || f.mode === 'calm' || f.mode === 'done', bow = f.mode === 'hello' && f.t > 0.5 && f.t < 1.2 || f.mode === 'done' && s.t > 0.5 ? 4 : 0, hot = Math.min(1, f.rage / 6);
          const c = flash(f) ? '#fff' : nice ? '#fff' : hot < 0.5 ? '#f0a79c' : RED, p = (col, a, b, w, h) => rect(g, col, x + a * k, feet - (22 - b) * k, w * k, h * k);
          if (!nice) x += Math.round(Math.sin(f.t * 60) * hot * 1.5);
          p(INK, -6, 11, 12, 8); p(nice ? '#8d8a80' : '#4a4852', -5, 12, 10, 6); p('#fff', -1.5, 11.5, 3, 3); p(RED, -0.7, 12, 1.4, 5); p(INK, -5, 18, 4, 4); p(INK, 1, 18, 4, 4);   // suit and tie
          const cx = x + f.face * bow, cy = feet - (22 - 5.5) * k + bow;
          disc(g, INK, cx, cy, 6.5 * k); disc(g, c, cx, cy, 6.5 * k - 1.5);
          rect(g, INK, cx - 5 * k, cy - 6 * k, 10 * k, 2.4 * k);
          const e = f.face * k, w = Math.max(1, Math.round(1.6 * k));
          if (nice) { line(g, INK, cx - 3.5 * k + e, cy, cx - 1.5 * k + e, cy); line(g, INK, cx + 1.5 * k + e, cy, cx + 3.5 * k + e, cy); rect(g, INK, cx - 1.5 * k + e, cy + 3 * k, 3 * k, 1); }
          else {
            for (const q of [-1, 1]) { line(g, INK, cx + q * 4 * k + e, cy - 2.6 * k, cx + q * 1.2 * k + e, cy - 0.8 * k, w); rect(g, INK, cx + q * 2.4 * k + e - w / 2, cy + 0.4 * k, w, w); }
            rect(g, INK, cx - 3 * k + e, cy + 2.6 * k, 6 * k, 2.2 * k); for (let i = 0; i < 4; i++) rect(g, '#fff', cx - 2.6 * k + e + i * 1.4 * k, cy + 3 * k, k, 1.4 * k);
          }
          for (let i = 0; i < Math.floor(f.rage); i++) { const a = -2.6 + i * 0.55; vein(g, i % 2 ? RED : INK, cx + Math.cos(a) * 8.5 * k, cy + Math.sin(a) * 8 * k, 2 + k + (Math.sin(f.t * 12 + i) > 0 ? 1 : 0)); }
          if (f.mode === 'hello' && s.locked && f.t > 0.3) { rect(g, INK, x - 52, feet - 50, 64, 15); rect(g, '#fff', x - 50, feet - 48, 60, 11); Font.draw(g, 'EXCUSE ME.', x - 20, feet - 45, INK, 1, 0.5); }
        },
      },
    };
  }

  const again = { again: true };
  return {
    name: 'anger', title: 'ANGER', orders: 'YOUR ORDERS: FEEL NOTHING. CONQUER IT.',
    wonTitle: 'CONQUERED', wonText: 'STRANGE. YOUR FACE FEELS DIFFERENT.',
    advice: s => s.locked ? 'HE FEEDS ON EVERY HIT. LET HIM COOL DOWN, THEN HIT HIM ONCE.' : ['COUNT TO TEN AND TRY AGAIN.', 'NOT EVERYTHING HERE NEEDS SHOOTING.', 'WAITING IS A MOVE TOO.'][Math.floor(s.time) % 3],
    // For the crowd: 0.35 is a small victory, 0.6 a medium one. feat is reaching a ledge marked in the map. boss is each hit he takes
    thrill: { kettle: 0.35, rival: 0.35, charger: 0.38, shouter: 0.33, doodle: 0.33, check: 0.35, feat: 0.62, boss: 0.38, win: 1 },
    letters: {
      V: ['vein', {}, 'w'], S: ['shouter', {}], s: ['shouter', { ...again, right: true }], K: ['kettle', {}], k: ['kettle', again],
      R: ['rival', {}], C: ['charger', {}], c: ['charger', again], D: ['doodle', {}], B: ['boss', {}],
    },
    foes,
    over(g, s, { bar }) {
      const boss = s.foes.find(f => f.kind === 'boss');
      if (boss && s.locked) bar(g, 211, boss.hp, 6, RED);
    },
    sections: [],                                                     // anger-map.js
  };
})();
