'use strict';
// Joy. It can't be held on to: each new flower bounces him higher than the last, and the same one twice doesn't. (Design: joy.md)
//
//   f  flower: asleep until he lands on it. shoot it and it shuts for a while. its stem goes down to whatever is below
//   G  giggler: shoot to tickle him, and his laugh is a staircase to the right      g  the same, to the left. it sets off others nearby
//   b  balloon: carries him up, and pops if he holds on too long. JUMP lets go      U  hugger: no harm, but he's stuck until he wriggles out
//   W  wet blanket: the only enemy. flowers under him sleep, and his drips hurt     B  the boss      D  the doodle (stage.js)
//
// In the state: chain { n, last }  bounces since he touched the ground, and the last flower.   paint  the color he has left behind
//               held, hug          the balloon he has, and who has him.                        drain  how much color is gone, while Joy cries
Manga.Joy = (() => {
  const { INK, PAPER, RED, Ink } = Manga, { rect, disc, line, drip, say } = Ink;
  const COLORS = ['#f08aa8', '#f6cf4a', '#6cc4d8', '#8fd07a', '#c08ae0'], YELLOW = '#f6cf4a', GRAY = '#c9c6bc', BLUSH = '#f08aa8';
  const UP = [331, 380, 429, 470], NAMES = ['DO', 'RE', 'MI', 'FA', 'SO', 'LA', 'TI', 'DO!'], NOTES = [523, 587, 659, 698, 784, 880, 988, 1047], CATCHES = 5;

  function paint(s, x, y, r, c) { s.paint.push({ x, y, r, c, at: s.time }); if (s.paint.length > 90) s.paint.shift(); }

  function sun(g, x, y, r, time, { sad = false, look = 0, wave = 0 } = {}) {
    const c = sad ? GRAY : YELLOW, k = r / 22;
    for (const [m, col] of [[1.3, INK], [0, c]]) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + (sad ? 0 : time * 0.8); disc(g, col, x + Math.cos(a) * 25 * k, y + Math.sin(a) * 25 * k, 5 * k + m); }
    if (r > 12) for (const q of [-1, 1]) { const up = sad ? 12 : Math.sin(time * (wave ? 12 : 5) + q) * 6 - (q === wave ? 18 : 6); line(g, INK, x + q * 28 * k, y + 4, x + q * 42 * k, y + 4 + up, 4); }
    disc(g, INK, x, y, r + 1.4); disc(g, sad ? '#dedbd0' : '#ffe27a', x, y, r);
    for (const q of [-1, 1]) {
      const ex = x + q * 8 * k + look * 3 * k;
      if (sad) { rect(g, INK, ex - 4 * k, y - 3 * k, 8 * k, 2); rect(g, '#7fc4f0', ex - 2 * k, y - k, 4 * k, 14 * k); }
      else { disc(g, INK, ex, y - 4 * k, 4 * k); rect(g, '#fff', ex, y - 7 * k, Math.max(1, 2 * k), Math.max(1, 2 * k)); disc(g, BLUSH, x + q * 14 * k + look * 2 * k, y + 4 * k, 2.6 * k); }
    }
    const wide = 8 * k; for (let j = 0; j < wide; j++) { const w = Math.sqrt(1 - j * j / wide / wide) * wide; if (sad) { if (j < 2) rect(g, INK, x - 4 * k, y + 9 * k + j, 8 * k, 1); } else rect(g, j > wide * 0.6 ? RED : INK, x - w + look * 3 * k, y + 5 * k + j, w * 2, 1); }
  }

  function foes(api) {
    const { T, H, arena, add, kill, mark, hurt, tile, setTile, solidAt, boxHits, random, cheer } = api;
    const gapTo = f => api.hero.x + 5 - f.x - f.w / 2, FLOOR = 12 * T;
    const color = f => COLORS[f.id % COLORS.length];
    const shutNear = (x, d, time) => { for (const o of api.s.foes) if (o.kind === 'flower' && Math.abs(o.x + 14 - x) < d) o.shut = Math.max(o.shut, time); };

    return {
      flower: {
        size: [28, 12],
        start(f) {
          f.shut = 0; f.sway = 0; f.y -= 16; f.root = f.y;
          const x = Math.floor(f.home.cx / T); let y = Math.floor((f.y + 14) / T); while (y < 14 && tile(x, y) !== '#') y++; f.root = y * T;
        },
        update(f, dt) {
          const s = api.s, h = api.hero, feet = h.y + h.h;
          f.shut = Math.max(0, f.shut - dt); f.sway = Math.max(0, f.sway - dt);
          if (f.shut || s.held || s.hug || h.vy <= 0 || h.x + h.w <= f.x || h.x >= f.x + f.w || feet < f.y || feet > f.y + 12) return;
          const fresh = s.chain.last !== f.id, n = fresh ? s.chain.n : 0, note = n % NAMES.length;
          h.y = f.y - h.h; h.vy = -UP[Math.min(n, UP.length - 1)]; h.jumping = h.ground = false; h.late = h.early = 0;
          s.chain = { n: n + 1, last: f.id }; f.sway = 0.4; f.sets = (f.sets || 0) + 1;
          mark(NAMES[note], f.x + 14, f.y - 4); Sound.tone(NOTES[note], NOTES[note], 0.22, 0.05);
          if (!f.awake || !fresh) paint(s, f.x + 14, f.y, 26 + Math.min(n, 3) * 8, color(f));
          f.awake = true; if (n === 3) cheer(0.4, 'four' + s.check);
        },
        touch: () => 0,
        hit(f) { if (f.shut > 2) return false; f.shut = 3; mark('OH.', f.x + 14, f.y - 4); Sound.tone(400, 200, 0.2, 0.04); },
        behind(g, f) { const x = f.x + 14; rect(g, INK, x - 2, f.y + 6, 4, f.root - f.y - 6); if (f.awake) { rect(g, '#5aa858', x - 1, f.y + 6, 2, f.root - f.y - 6); for (let y = f.y + 22, k = 1; y < f.root; y += 18, k = -k) { disc(g, INK, x + k * 5, y, 3.4); disc(g, '#5aa858', x + k * 5, y, 2.2); } } },
        draw(g, f) {
          const x = f.x + 14, y = f.y + 6 + (f.sway > 0 ? Math.round(Math.sin(f.sway * 25) * 4 * f.sway) : 0);
          if (f.shut > 0) { disc(g, INK, x, y, 7); disc(g, f.awake ? color(f) : GRAY, x, y, 5.6); line(g, INK, x - 3, y - 4, x, y + 3); line(g, INK, x + 3, y - 4, x, y + 3); return; }
          if (!f.awake) { for (const [m, c] of [[1.4, INK], [0, GRAY]]) for (let i = 0; i < 6; i++) disc(g, c, x - 9 + i * 3.6, y + 2 - Math.abs(i - 2.5), 3 + m); rect(g, INK, x - 4, y, 3, 1); rect(g, INK, x + 2, y, 3, 1); rect(g, INK, x - 1, y + 3, 2, 1); return; }
          for (const [m, c] of [[1.4, INK], [0, color(f)]]) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; disc(g, c, x + Math.cos(a) * 10, y + Math.sin(a) * 4.5, 4.4 + m); }
          disc(g, INK, x, y, 6); disc(g, '#fff4c0', x, y, 5); rect(g, INK, x - 3, y - 2, 1, 2); rect(g, INK, x + 2, y - 2, 1, 2); rect(g, INK, x - 2, y + 1, 4, 1);
        },
      },

      giggler: {
        size: [26, 26],
        start(f) { f.laugh = 0; f.told = 0; f.face = f.left ? -1 : 1; },
        update(f, dt) {
          if (f.start > 0 && (f.start -= dt) <= 0) this.go(f);
          if (f.laugh <= 0) return;
          f.laugh -= dt;
          if (f.told < 4 && f.laugh < 5 - f.told * 0.22) {
            const i = f.told++, x = f.x + 13 + f.face * (27 + i * 23), y = f.y + 26 - 26 - i * 23;
            add('ha', x, y, { c: COLORS[i % COLORS.length] }); Sound.tone(500 + i * 120, 700 + i * 120, 0.1, 0.05);
          }
        },
        go(f) {
          if (f.laugh > 0) return;
          f.laugh = 5; f.told = 0; paint(api.s, f.x + 13, f.y + 8, 40, COLORS[3]); cheer(0.33, f.id);
          for (const o of api.s.foes) if (o.kind === 'giggler' && o.id !== f.id && !(o.laugh > 0) && !(o.start > 0) && Math.abs(o.x - f.x) < 150) o.start = 0.6;
        },
        touch: () => 0,
        hit(f) { this.go(f); },
        draw(g, f) {
          const on = f.laugh > 0, x = f.x + 13, y = f.y + 13 + (on ? Math.round(Math.sin(f.t * 30)) : 0);
          disc(g, INK, x, y, 12.8); disc(g, on ? YELLOW : '#fff', x, y, 11.4);
          if (on) { for (const k of [-5, 5]) { line(g, INK, x + k - 3, y - 2, x + k, y - 5, 2); line(g, INK, x + k, y - 5, x + k + 3, y - 2, 2); } rect(g, INK, x - 7, y + 2, 14, 7); rect(g, RED, x - 5, y + 5, 10, 3); for (const k of [-14, 14]) disc(g, '#7fc4f0', x + k + Math.sin(f.t * 20) * 2, y - 5, 2); }
          else { rect(g, INK, x - 6, y - 4, 3, 3); rect(g, INK, x + 3, y - 4, 3, 3); rect(g, INK, x - 4, y + 4, 8, 2); if (f.start > 0 || Math.floor(f.t * 3) % 5 === 0) { rect(g, INK, x - 5, y + 3, 1, 1); rect(g, INK, x + 4, y + 3, 1, 1); disc(g, BLUSH, x - 8, y + 2, 1.6); disc(g, BLUSH, x + 8, y + 2, 1.6); } }      // trying not to
        },
      },
      ha: {
        size: [26, 16], ride: true,
        update(f) { if (f.t > 5) f.dead = true; },
        touch: () => 0,
        draw(g, f) { if (f.t > 4.2 && Math.floor(f.t * 14) % 2) return; const n = f.t < 0.15 ? 3 : 0; rect(g, INK, f.x - n, f.y - n, 26 + n * 2, 16 + n * 2); rect(g, f.c, f.x + 1, f.y + 1, 24, 14); Font.draw(g, 'HA', f.x + 13, f.y + 3, INK, 2, 0.5); },
      },

      balloon: {
        size: [16, 46],
        start(f) { f.y0 = f.y; f.used = 0; },
        update(f, dt) {
          const s = api.s, h = api.hero;
          if (s.held !== f.id) {
            if (f.let) { f.y -= 90 * dt; if (f.y < -50) f.gone = 1.5; return; }
            f.y = f.y0 + Math.sin(f.t * 2) * 3;
            if (!s.held && !s.hug && h.stun <= 0 && api.overlap(h, { x: f.x + 1, y: f.y + 20, w: 14, h: 26 })) { s.held = f.id; s.chain = { n: 0, last: 0 }; Sound.tone(300, 600, 0.15, 0.04); paint(s, f.x + 8, f.y + 8, 30, color(f)); }
            return;
          }
          f.used += dt; const free = h.early > 0;
          if (free || h.stun > 0 || f.used > 2.5) {
            s.held = 0; h.ground = false; h.early = 0;
            if (free) { h.vy = -300; h.jumping = true; f.let = true; Sound.tone(260, 520, 0.12, 0.025); } else { mark('POP!', f.x + 8, f.y, 2); Sound.hiss(0.1, 0.12); f.gone = 1.5; }
            return;
          }
          h.x -= h.vx * dt * 0.5; if (boxHits(h)) h.x += h.vx * dt * 0.5;      // slow to steer
          h.vy = h.y > 34 ? -55 : 0; h.jumping = false; f.x = h.x - 3; f.y = h.y - 38;
        },
        touch: () => 0,
        draw(g, f) {
          const x = f.x + 8, held = api.s.held === f.id, r = 9 + f.used * 2.2, y = f.y + 12 - f.used * 2, shake = f.used > 1.7 ? Math.round(Math.sin(f.t * 60)) : 0;
          for (let i = 0; i < 26; i++) rect(g, INK, x + Math.sin(i * 0.35 + f.t * 3) * (held ? 0.6 : 2), f.y + 20 + i, 1, 1);
          disc(g, INK, x + shake, y, r + 1.4); disc(g, f.used > 1.7 ? RED : color(f), x + shake, y, r); rect(g, '#fff', x + shake - r * 0.5, y - r * 0.5, 3, 3); rect(g, INK, x - 2, y + r, 4, 3);
        },
      },

      hugger: {
        size: [20, 24],
        start(f) { f.tired = 0; f.vy = 0; },
        update(f, dt) {
          const s = api.s, h = api.hero, gap = gapTo(f), feet = f.y + f.h;
          f.tired -= dt; f.shy = (f.shy || 0) - dt;
          if (s.hug === f.id) {
            h.stun = 0.06; h.vx = 0; h.vy = Math.max(0, h.vy); h.run = 0;
            if (h.early > 0) { h.early = 0; f.left--; mark(['', 'NNGH', 'NNGH'][f.left] || 'WHEW', h.x + 5, h.y - 4); Sound.tone(300, 380, 0.06, 0.04); }
            if (f.left <= 0) { s.hug = 0; f.tired = 5; h.stun = 0; h.vy = -230; h.safe = Math.max(h.safe, 0.6); }
            return;
          }
          if (f.tired > 0 || f.shy > 0) return;
          if (Math.abs(gap) < 12 && Math.abs(h.y + h.h - feet) < 12 && !s.hug && !s.held && h.stun <= 0) {
            s.hug = f.id; f.left = 3; mark('HUG!', f.x + 10, f.y - 6, 2, '#d9608f'); Sound.tone(500, 900, 0.2, 0.04); shutNear(f.x + 10, 90, 4); return;
          }
          if (Math.abs(gap) < 120 && Math.abs(h.y + h.h - feet) < 60) { const k = Math.sign(gap); f.face = k; if (solidAt(f.x + 10 + k * 14, feet + 2) && !solidAt(f.x + 10 + k * 14, feet - 8)) f.x += k * 62 * dt; }
        },
        touch: () => 0,
        hit(f) { f.shy = 1.6; mark('AWW', f.x + 10, f.y); Sound.tone(700, 900, 0.1, 0.03); },
        draw(g, f) {
          const x = f.x + 10, y = f.y, hug = api.s.hug === f.id, on = !(f.tired > 0) && !(f.shy > 0), step = on && !hug ? Math.round(Math.sin(f.t * 14) * 2) : 0;
          rect(g, INK, x - 6 + step, y + 20, 5, 4); rect(g, INK, x + 1 - step, y + 20, 5, 4);
          disc(g, INK, x, y + 11, 11); disc(g, '#f5a3c4', x, y + 11, 9.6);
          for (const k of [-1, 1]) { const ax = x + k * (hug ? 7 : on ? 19 : 11), ay = y + (hug ? 14 : on ? 4 + Math.sin(f.t * 14) * 2 : 17); line(g, INK, x + k * 9, y + 11, ax, ay, 5); line(g, '#f5a3c4', x + k * 9, y + 11, ax, ay, 3); }
          for (const k of [-4, 4]) { if (f.tired > 0 || hug) { rect(g, INK, x + k - 2, y + 9, 4, 1); } else rect(g, INK, x + k - 1, y + 8, 2, 3); disc(g, '#e0607f', x + k * 1.7, y + 13, 1.5); }
          rect(g, INK, x - 2, y + 14, 5, 1); rect(g, INK, x - 1, y + 15, 3, 1);
          if (on) for (let i = 0; i < 2; i++) { const q = (f.t * 0.8 + i / 2) % 1, hx = x + (i ? 12 : -12), hy = y - 2 - q * 12; for (const k of [-1, 1]) disc(g, RED, hx + k * 1.6, hy, 1.7); rect(g, RED, hx - 1, hy + 2, 3, 1); rect(g, RED, hx, hy + 3, 1, 1); }
        },
      },

      blanket: {
        size: [44, 44],
        start(f) { f.hp = 3; f.x0 = f.x; f.y0 = f.y; f.wet = 0; f.sore = 0; },
        update(f, dt) {
          f.sore -= dt; f.x = f.x0 + Math.sin(f.t * 0.7) * 30; f.y = f.y0 + Math.sin(f.t * 1.9) * 5;
          shutNear(f.x + 22, 46, 0.25);
          if ((f.wet += dt) > 0.85) { f.wet = 0; add('drop', f.x + 6 + random() * 32, f.y + 56); }
        },
        hit(f) { f.hp--; f.sore = 0.25; Sound.tone(300, 200, 0.08, 0.05); if (f.hp <= 0) { kill(f, 'HMPH.'); paint(api.s, f.x + 22, f.y + 20, 54, COLORS[2]); } },
        draw(g, f) {
          const x = f.x + 22, y = f.y, c = f.sore > 0 && Math.floor(f.sore * 30) % 2 ? '#fff' : '#8f9aa8';
          for (const [k, m] of [[INK, 0], [c, 2]]) { disc(g, k, x, y + 20, 22 - m); rect(g, k, x - 22 + m, y + 20, 44 - m * 2, 20 - m); for (let i = 0; i < 4; i++) disc(g, k, x - 16.5 + i * 11, y + 38 + Math.sin(f.t * 4 + i), 6 - m); }
          for (const k of [-8, 8]) { line(g, INK, x + k - 4, y + 15 + (k < 0 ? 2 : -1), x + k + 4, y + 15 + (k < 0 ? -1 : 2), 2); rect(g, INK, x + k - 1, y + 19, 3, 3); }
          line(g, INK, x - 5, y + 31, x + 5, y + 31, 2);
          if (f.t % 5 < 2.6) say(g, ['CAREFUL. YOU\'LL FALL.', 'IT WON\'T LAST.', 'DON\'T GET EXCITED.'][Math.floor(f.t / 5 + f.home.cx) % 3], x, y - 16);
        },
      },
      drop: {
        size: [6, 9], start(f) { f.vy = 30; },
        update(f, dt) { f.vy = Math.min(230, f.vy + 420 * dt); f.y += f.vy * dt; if (boxHits(f) || f.y > H) f.dead = true; },
        draw(g, f) { drip(g, f.x + 3, f.y + 5, 3); },
      },

      // Tag, and he's it. It hops around out of reach of a plain jump, and higher after every catch. Then a door opens, and it's over when he leaves.
      boss: {
        size: [40, 40],
        start(f) { Object.assign(f, { hp: CATCHES, mode: 'hello', cx: arena + 9 * T, cy: 80, to: arena + 9 * T, next: 0, stomp: 3.5, giddy: 0, extra: 0 }); },
        update(f, dt) {
          const s = api.s, h = api.hero, caught = CATCHES - f.hp, open = f.hp <= 0, lift = open ? 14 : Math.min(4, caught) * 9;      // how much higher it hops. once the door is open it's only for fun
          if (!s.locked || Math.abs(s.cam - arena) > 1) { f.t = 0; return; }
          f.giddy -= dt; s.drain = Math.max(0, Math.min(1, s.drain + (f.mode === 'cry' ? dt * 2 : -dt * 1.5)));
          const air = 88 - lift - Math.abs(Math.sin(f.t * (2.6 + caught * 0.15))) * (34 - lift * 0.4);
          if (f.mode === 'hello') { f.cy = air; if (f.t > 2) f.mode = 'play'; }
          else if (f.mode === 'play') {
            f.cy += (air - f.cy) * Math.min(1, dt * 10);
            if ((f.next -= dt) <= 0) { f.next = 1.3 - caught * 0.08; f.to = arena + T + 28 + random() * (14 * T - 56); }
            const step = (62 + caught * 11) * dt; f.cx += Math.max(-step, Math.min(step, f.to - f.cx));
            if (!open && (f.stomp -= dt) <= 0) { f.mode = 'wind'; f.wait = 0.75; mark('WHEEE!', f.cx, Math.max(48, f.cy - 34), 2); Sound.tone(500, 1200, 0.5, 0.05); }
          } else if (f.mode === 'wind') { if ((f.wait -= dt) <= 0) f.mode = 'drop'; }
          else if (f.mode === 'drop') {
            f.cy += 330 * dt;
            if (f.cy > FLOOR - 22) { f.cy = FLOOR - 22; f.mode = 'rise'; f.wait = 0.35; s.shake = 0.2; Sound.tone(110, 50, 0.25, 0.08); for (const k of [-1, 1]) add('confetti', f.cx + k * 22, FLOOR, { face: k }); }
          } else if (f.mode === 'rise') {
            if ((f.wait -= dt) < 0) { f.cy -= 190 * dt; if (f.cy <= 88 - lift) { f.mode = 'play'; f.stomp = 3.6 - caught * 0.25; f.t = 0; } }
          } else if (f.mode === 'cry') { f.cy = Math.min(FLOOR - 22, f.cy + 160 * dt); shutNear(arena + 8 * T, 200, 0.3); if ((f.wait -= dt) <= 0) f.mode = 'rise'; }
          f.x = f.cx - 20; f.y = f.cy - 20;

          const near = api.overlap(h, f, 1);
          if (near && f.mode === 'drop') { if (h.safe <= 0) mark('SORRY!', f.cx, Math.max(48, f.cy - 34), 2); hurt(1, f.cx); }
          else if (near && f.mode === 'play' && f.giddy <= 0) {
            f.giddy = 1.1; f.t = 0; f.to = h.x < arena + 8 * T ? arena + 13 * T : arena + 3 * T; f.next = 1; paint(s, f.cx, f.cy, 46, COLORS[(caught + f.extra) % COLORS.length]);
            for (let i = 0; i < 4; i++) Sound.tone(NOTES[(i * 2 + caught) % 8], NOTES[(i * 2 + caught) % 8], 0.1 + i * 0.08, 0.03);
            if (open) { f.extra++; mark(['AGAIN!', 'HEE HEE!', 'GOT ME!'][f.extra % 3], f.cx, Math.max(48, f.cy - 34), 2); }
            else {
              f.hp--; mark(f.hp ? 'AGAIN! AGAIN!' : 'YOU GOT ME!', f.cx, Math.max(48, f.cy - 34), 2);
              if (!f.hp) { s.calm = true; f.openAt = s.time; for (const y of [9, 10, 11]) setTile(arena / T + 15, y, ' '); for (const o of s.foes) if (o.kind === 'confetti') o.dead = true; Sound.tone(260, 520, 0.6, 0.05); }
            }
          }
          if (open && h.x + 5 > arena + 15 * T) { f.mode = 'done'; f.fx = f.cx; f.fy = f.cy; api.win(); }
        },
        touch: () => 0,
        hit(f) {
          if (f.mode === 'hello' || f.mode === 'cry' || f.mode === 'done') return false;
          f.mode = 'cry'; f.wait = 3.6; mark('OW.', f.cx, Math.max(48, f.cy - 34), 2); Sound.tone(500, 150, 0.5, 0.05); api.s.chain = { n: 0, last: 0 };
        },
        behind(g, f) {
          if (f.hp > 0) return;
          const s = api.s, x = arena + 15 * T, reach = 14 + Math.max(0, Math.min(1, (s.time - f.openAt - 40) / 15)) * 110;      // stay as long as you like. the light only reaches a little farther
          g.save(); g.globalAlpha = 0.75; for (let j = 0; j < 48; j += 2) rect(g, '#fff6c8', x - reach * (0.4 + j / 80), 144 + j, reach * (0.4 + j / 80), 2); g.restore();
          rect(g, '#fffbe8', x, 144, T, 48); rect(g, INK, x - 2, 142, 2, 50); rect(g, INK, x - 2, 142, T + 2, 2);
        },
        draw(g, f) {
          const s = api.s, h = s.hero, look = Math.max(-1, Math.min(1, (h.x - f.cx) / 60));
          if (f.mode === 'done') {
            const t = Math.max(0, Math.min(1, (s.t - 1.5) / 1.1)), x = f.fx + (h.x - 3 - f.fx) * t, y = f.fy + (h.y - 1 - f.fy) * t - Math.sin(t * 3.14) * 30;
            sun(g, x, y, 21 - 16 * t, s.time, { look: 1, wave: t ? 0 : 1 });
            if (s.t > 0.2 && s.t < 1.6) say(g, 'BYE! THAT WAS THE BEST ONE!', Math.min(f.fx, arena + 9 * T), f.fy + 36);
            return;
          }
          const shake = f.mode === 'wind' ? Math.round(Math.sin(f.wait * 70) * 2) : 0; sun(g, f.cx + shake, f.cy, 21, s.time, { sad: f.mode === 'cry', look });
          if (f.mode === 'hello' && s.locked && f.t > 0.3) say(g, 'YOU CAME! LET\'S PLAY!', f.cx, f.cy + 36);
          if (f.hp <= 0 && f.giddy <= 0 && (s.time - f.openAt) % 7 < 3) say(g, 'ONE MORE?', f.cx, f.cy + 36);
        },
      },
      confetti: {
        size: [14, 14],
        update(f, dt) { f.x += f.face * 105 * dt; if (boxHits({ x: f.x, y: f.y, w: f.w, h: f.h - 1 })) f.dead = true; },
        draw(g, f) { for (let i = 0; i < 9; i++) { const a = i * 2.4 + f.t * 9 * f.face, r = 3 + i % 4 * 2, x = f.x + 7 + Math.cos(a) * r, y = f.y + 7 + Math.sin(a) * r; rect(g, INK, x - 1, y - 1, 5, 4); rect(g, COLORS[i % 5], x, y, 3, 2); } },
      },
    };
  }

  let dots = null;
  return {
    name: 'joy', title: 'JOY', orders: 'YOUR ORDERS: FEEL NOTHING. CONQUER IT.', color: '#d08a10', boss: CATCHES,
    wonTitle: 'CONQUERED', wonText: 'STRANGE. YOU LEFT, AND IT CAME WITH YOU.', lostTitle: 'TIRED OUT',
    advice: s => s.locked ? 'ONE FLOWER, THEN A DIFFERENT ONE.' : ['THE SECOND TIME IS NEVER AS HIGH.', 'KEEP GOING. THERE\'S ANOTHER ONE.', 'IT\'S ALL RIGHT TO LET GO.'][Math.floor(s.time) % 3],
    thrill: { blanket: 0.38, doodle: 0.33, check: 0.35, feat: 0.62, boss: 0.45, win: 1 },
    letters: {
      f: ['flower', {}], G: ['giggler', {}], g: ['giggler', { left: true }], b: ['balloon', {}], U: ['hugger', {}], W: ['blanket', {}], D: ['doodle', {}], B: ['boss', {}],
    },
    foes,
    begin(s) { Object.assign(s, { chain: { n: 0, last: 0 }, paint: [], held: 0, hug: 0, drain: 0 }); },
    tick(s) {
      if (s.hero.ground) s.chain = { n: 0, last: 0 };
      for (const k of ['held', 'hug']) if (s[k] && !s.foes.some(f => f.id === s[k] && !f.dead && !(f.gone > 0))) s[k] = 0;
    },
    // A gray page, and the color he has left on it
    page(g, s) {
      const cam = Math.round(s.cam);
      if (!dots) { dots = makeCanvas(272, 224); const p = dots.getContext('2d'); p.fillStyle = '#dedbd0'; for (let y = 0; y < 224; y += 8) for (let x = y % 16 ? 4 : 0; x < 272; x += 8) p.fillRect(x, y, 2, 2); }
      g.drawImage(dots, -Math.round(cam * 0.4) % 16, 0);
      g.save(); g.globalAlpha = 0.32 * (1 - s.drain * 0.85);
      for (const p of s.paint) {
        const x = p.x - cam; if (x < -90 || x > 346) continue;
        const r = p.r * Math.min(1, 0.3 + (s.time - p.at) * 3); disc(g, p.c, x, p.y, r);
        for (let i = 0; i < 7; i++) { const a = i * 0.9 + p.x; disc(g, p.c, x + Math.cos(a) * r * 1.15, p.y + Math.sin(a) * r * 1.1, r * 0.16); }
      }
      g.restore();
    },
    over(g, s, { bar }) { const boss = s.foes.find(f => f.kind === 'boss'); if (boss && s.locked && boss.hp > 0) bar(g, 217, boss.hp, CATCHES, YELLOW); },
    sections: [],                                                      // joy-map.js
  };
})();
