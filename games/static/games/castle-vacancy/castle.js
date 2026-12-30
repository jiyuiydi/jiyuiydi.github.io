'use strict';
// Castle Vacancy, the rules of one night. It draws nothing and makes no sound: tell(what, details) says what happened.
// Everyone stands on a floor, 0 to 2, at x. y is where their feet are, and is only free for the Count and for things that fall.
Object.assign(CastleVacancy, (() => {
  const W = 1024, H = 300, RISE = 88, FLOORS = 3, BED = 950, NIGHT = 240, CHARM = 11, AGAIN = 11;      // BED: how far right the bedrooms start, on the top floor. seconds: the night, the charm, and until it works again
  const level = f => 280 - f * RISE;
  const STAIRS = [{ f: 0, x0: 700, x1: 788 }, { f: 0, x0: 960, x1: 872 }, { f: 1, x0: 120, x1: 208 }, { f: 1, x0: 440, x1: 352 }];      // from x0 on floor f to x1 on the one above
  const DOORS = [[0, 256], [0, 560], [0, 836], [1, 290], [1, 580], [1, 836], [2, 280], [2, 560], [2, 800]];
  const HOLDS = { pantry: 'garlic', dresser: 'candle', table: 'chicken' };      // furniture, and what falls out of it
  const FURNITURE = [['table', 0, 150], ['dresser', 0, 330], ['pantry', 0, 480], ['table', 0, 640], ['pantry', 1, 740], ['dresser', 1, 660], ['table', 1, 500], ['pantry', 1, 250], ['dresser', 2, 440], ['table', 2, 620], ['pantry', 2, 700], ['dresser', 2, 860]];
  const KINDS = {
    wolf: { hp: 4, walk: 20, chase: 44, smash: 1, wind: 0.4 },      // smash: how hard it hits furniture. wind: how long before it hits someone, so you can see it coming
    mummy: { hp: 7, walk: 10, chase: 20, smash: 2, wind: 0.55 },
  };
  const MONSTERS = [['mummy', 0, 430], ['wolf', 1, 700], ['mummy', 1, 520], ['mummy', 2, 420], ['wolf', 2, 690]];
  const GUESTS = { pearl: { walk: 20, stairs: 0.45, stop: 0.5 }, hank: { walk: 27, stairs: 0.6, stop: 0.2 }, tuck: { walk: 31, stairs: 0.5, stop: 0.1 } };      // stairs: how often they take some. stop: how often they stop to look at something
  const CRACKS = [[0, 210], [1, 420], [2, 480]], STEP = Math.hypot(1, 1);
  const near = (a, b, far) => Math.abs(a.x - b.x) < far;

  function night(tell = () => { }, chance = Math.random) {
    const me = { x: 200, y: level(0), face: -1, air: false, carry: null, strike: 0, gust: 0, held: 0, armed: false, moving: false };
    const doors = DOORS.map(([f, x]) => ({ f, x, shut: 0 })), cracks = CRACKS.map(([f, x]) => ({ f, x, open: false }));
    const things = FURNITURE.map(([kind, f, x]) => ({ kind, f, x, y: level(f), hp: 5, big: true, falling: null }));
    const monsters = MONSTERS.map(([kind, f, x], n) => ({ kind, f, x, home: x, dir: n % 2 ? 1 : -1, hp: KINDS[kind].hp, push: 0, stun: 0, heap: 0, rest: 0, wind: 0, flee: 0, smash: 0, turn: 2 + n, doing: 'walk' }));
    const guests = Object.keys(GUESTS).map((id, n) => ({ id, f: 0, x: 64 - n * 22, dir: 1, hearts: 3, stair: null, push: 0, sore: 0, panic: 0, charmed: false, pause: 1 + n * 0.3, next: 4 + n, has: null, uses: 0, scared: 0, hits: 0, ate: 0, wary: 0, state: 'here' }));
    const it = { me, doors, cracks, things, monsters, guests, charm: 0, again: 0, time: NIGHT, over: false };

    const y = g => (g.stair ? level(g.stair.s.f) - RISE * g.stair.k : level(g.f));
    const shutBetween = (f, a, b) => doors.find(d => d.f === f && d.shut > 0 && d.x > Math.min(a, b) && d.x < Math.max(a, b));
    const here = () => guests.filter(g => g.state === 'here');
    const standing = () => FLOORS - 1 - Math.round((me.y - level(FLOORS - 1)) / RISE);

    // Move along a floor. -> false if a wall or a shut door is in the way
    function step(o, by, wide = 7) {
      const to = o.x + by, ahead = to + Math.sign(by) * wide;
      if (ahead < 6 || ahead > W - 6 || doors.some(d => d.f === o.f && d.shut > 0 && (o.x - d.x) * (ahead - d.x) <= 0)) return false;
      o.x = to; return true;
    }
    function shove(o, dt) { if (Math.abs(o.push) < 4) { o.push = 0; return; } step(o, o.push * dt); o.push *= Math.exp(-5 * dt); }

    // ---- the Count ----
    function sink(f) { me.air = true; me.y = level(f) + 6; me.held = 0; me.armed = false; tell('bat'); }
    function grab() {
      const f = standing();
      if (me.carry) { const t = me.carry; me.carry = null; Object.assign(t, { f, x: me.x, y: level(f), falling: null }); things.push(t); tell('put', t); return; }
      const t = things.filter(t => !t.falling && t.f === f && near(t, me, 18)).sort((a, b) => a.big - b.big || Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
      if (t) { things.splice(things.indexOf(t), 1); me.carry = t; tell('grab', t); }
    }
    function letGo(vx, vy) { const t = me.carry; me.carry = null; Object.assign(t, { x: me.x, y: me.y - (vy ? 20 : 0), falling: { vx, vy, from: me.y, thrown: !!vy } }); things.push(t); tell('drop', t); }
    function strike() {
      me.strike = 0.3; tell('strike');
      const weapon = me.carry && me.carry.kind;
      for (const m of monsters) {
        if (m.heap || Math.abs(level(m.f) - me.y) > 26 || (m.x - me.x) * me.face < -8 || (m.x - me.x) * me.face > 32) continue;
        const fits = weapon === 'garlic' && m.kind === 'wolf' || weapon === 'candle' && m.kind === 'mummy';
        if (fits && me.carry) me.carry = null;
        hit(m, fits ? 9 : 1, me.face * 110);
      }
      const c = cracks.find(c => !c.open && Math.abs(level(c.f) - me.y) < 40 && near(c, { x: me.x + me.face * 12 }, 20));
      if (c) { c.open = true; things.push({ kind: 'chicken', f: c.f, x: c.x, y: level(c.f), falling: null, big: false }); tell('chicken', c); }
    }
    function gust() {
      me.gust = 0.75; tell('gust');
      const blown = (o, up) => Math.abs(up - me.y) < 34 && (o.x - me.x) * me.face > -10 && (o.x - me.x) * me.face < 100;
      const d = doors.filter(d => blown(d, level(d.f)) && near(d, me, 74)).sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0];
      const past = o => !d || !d.shut || (o.x - d.x) * me.face < 0;      // wind doesn't get through a door that's shut
      for (const m of monsters) if (!m.heap && blown(m, level(m.f)) && past(m)) { m.push = me.face * 210; m.stun = Math.max(m.stun, 0.5); m.wind = 0; m.smash = 0; }
      for (const g of here()) if (!g.stair && blown(g, y(g)) && past(g)) { g.push = me.face * 130; g.dir = me.face; g.next = 5; g.pause = 0; }
      if (d) { d.shut = d.shut > 0 ? 0 : 11; tell('door', d); }
    }
    function hit(m, power, push = 0) {
      if (m.heap) return;
      m.hp -= power; m.push = push; m.stun = 0.45; m.wind = 0; m.smash = 0;
      if (m.hp <= 0) { m.hp = 0; m.heap = 16; m.push = 0; tell('heap', m); } else tell('hit', m);
    }

    function count(dt, pad) {
      const speed = me.air ? (me.carry && me.carry.big ? 105 : 155) : 85;
      me.strike = Math.max(0, me.strike - dt); me.gust = Math.max(0, me.gust - dt);
      if (pad.x) me.face = Math.sign(pad.x);
      me.moving = !!pad.x; me.x = Math.max(12, Math.min(W - 12, me.x + pad.x * speed * dt));
      if (me.air) {
        const was = me.y; me.y = Math.max(34, me.y + pad.y * speed * 0.85 * dt);
        if (pad.y >= 0) for (let f = 0; f < FLOORS; f++) if (me.y >= level(f) - 7 && was <= level(f) + 2) { me.y = level(f); me.air = false; me.held = 0; me.armed = false; tell('land'); break; }
      } else if (pad.y < 0) { me.air = true; me.y -= 2; tell('bat'); }
      else if (pad.y > 0) { if (pad.hit.down) me.armed = true; me.held += dt; if (me.held > 0.2 && standing() > 0) sink(standing()); }
      else { if (me.armed && me.held) grab(); me.held = 0; me.armed = false; }
      if (pad.hit.action && !me.strike) {
        if (me.carry && me.carry.big) { if (me.air) letGo(0, 0); else letGo(me.face * 130, -90); me.strike = 0.2; }
        else if (me.carry && me.air) letGo(0, 0); else strike();
      }
      if (pad.hit.fire && !me.gust) gust();
      // Whatever he's carrying goes to the guest he touches
      if (me.carry && !me.carry.big) { const g = here().find(g => near(g, me, 14) && Math.abs(y(g) - me.y) < 30 && takes(g, me.carry.kind)); if (g) { give(g, me.carry.kind); me.carry = null; } }
      if (!me.air) greet();
    }
    const takes = (g, kind) => (kind === 'chicken' ? g.hearts < 3 : g.has !== kind);
    function give(g, kind) { if (kind === 'chicken') { g.hearts++; g.ate++; } else { g.has = kind; g.uses = kind === 'garlic' ? 3 : 1; if (kind === 'garlic') g.charmed = false; } tell('give', { g, kind }); }
    // He's on the floor, where they can see who he is
    function greet() {
      const f = standing(), sees = here().filter(g => !g.stair && g.f === f && !g.charmed && near(g, me, 60) && !shutBetween(f, g.x, me.x));
      if (!it.again && !it.charm && sees.some(g => g.has !== 'garlic')) {
        it.charm = CHARM; for (const g of here()) if (g.has !== 'garlic' && Math.abs(y(g) - me.y) < 50 && near(g, me, 120)) { g.charmed = true; g.panic = 0; }
        tell('charm'); return;
      }
      for (const g of sees) if (!g.wary && !g.panic && (me.x - g.x) * g.dir > 0) { g.scared++; g.wary = 3; scare(g, me.x, 1.6); tell('seen', g); }
    }
    function scare(g, from, time) { g.panic = time; g.dir = g.x < from ? -1 : 1; g.pause = 0; }

    // ---- the guests ----
    function hurt(g, from) {
      g.hearts--; g.hits++; g.sore = 2.6; if (!g.stair) g.push = (g.x < from ? -1 : 1) * 150;
      if (g.hearts <= 0) { g.state = 'gone'; g.charmed = false; tell('faint', g); return; }
      if (!g.charmed) scare(g, from, 2);
      tell('ouch', g);
    }
    const climb = (g, s, up) => { g.stair = { s, k: up ? 0 : 1, up }; g.x = up ? s.x0 : s.x1; g.dir = Math.sign(s.x1 - s.x0) * (up ? 1 : -1); g.push = 0; };
    function guest(g, dt) {
      for (const n of ['sore', 'panic', 'wary']) g[n] = Math.max(0, g[n] - dt);
      if (!it.charm) g.charmed = false;
      const own = GUESTS[g.id], speed = g.charmed ? 36 : g.panic ? 56 : own.walk;
      if (g.stair) {
        const { s, up } = g.stair; g.stair.k += (up ? 1 : -1) * speed * dt / (RISE * STEP); g.x = s.x0 + (s.x1 - s.x0) * g.stair.k;
        if (g.stair.k >= 1 || g.stair.k <= 0) { g.f = s.f + (g.stair.k >= 1 ? 1 : 0); g.x = g.stair.k >= 1 ? s.x1 : s.x0; g.stair = null; g.next = 5; }
        return;
      }
      if (g.push) { shove(g, dt); if (Math.abs(g.push) > 30) return; }
      if (g.f === FLOORS - 1 && g.x > BED) { g.state = 'bed'; tell('bed', g); return; }
      const food = g.hearts < 3 && things.find(t => t.kind === 'chicken' && !t.falling && t.f === g.f && near(t, g, 9)); if (food) { things.splice(things.indexOf(food), 1); give(g, 'chicken'); }
      if (g.charmed) {                                       // straight to bed
        const ways = STAIRS.filter(s => s.f === g.f), open = ways.filter(s => !shutBetween(g.f, g.x, s.x0)), after = s => Math.abs(g.x - s.x0) + (g.f ? BED - s.x1 : s.x1 - 440);
        const s = (open.length ? open : ways).sort((a, b) => after(a) - after(b))[0], to = s ? s.x0 : BED + 10;
        g.dir = Math.sign(to - g.x) || 1; g.stuck = !step(g, g.dir * speed * dt);
        if (s && Math.abs(g.x - to) < 2) climb(g, s, true);
        return;
      }
      if (!g.panic) {
        const m = !g.sore && monsters.find(m => !m.heap && m.f === g.f && (m.x - g.x) * g.dir > 0 && near(m, g, 52) && !shutBetween(g.f, g.x, m.x));
        if (m) { scare(g, m.x, 1.5); tell('scream', g); return; }
        if (g.pause > 0) { g.pause -= dt; return; }
        if ((g.next -= dt) < 0) { g.next = 3 + chance() * 4; if (chance() < own.stop) g.pause = 1.2 + chance(); if (chance() < 0.25) g.dir *= -1; }
      }
      const was = g.x; if (!step(g, g.dir * speed * dt)) { g.dir *= -1; return; }
      if (!g.panic) for (const s of STAIRS) for (const [f, x, up] of [[s.f, s.x0, true], [s.f + 1, s.x1, false]]) if (g.f === f && (was - x) * (g.x - x) <= 0 && was !== x && chance() < (up ? own.stairs : 0.12)) { climb(g, s, up); return; }
    }

    // ---- the monsters ----
    function monster(m, dt) {
      const kind = KINDS[m.kind], weak = m.hp <= 1 ? 0.55 : 1;
      if (m.heap) { if ((m.heap -= dt) <= 0) { m.heap = 0; m.hp = kind.hp; tell('rise', m); } return; }
      for (const n of ['stun', 'rest', 'flee']) m[n] = Math.max(0, m[n] - dt);
      m.doing = 'walk'; m.prey = null; shove(m, dt);
      if (m.stun) { m.doing = 'stun'; return; }
      if (m.flee) { if (!step(m, m.dir * kind.chase * dt)) m.dir *= -1; return; }
      const prey = here().filter(g => !g.stair && g.f === m.f && near(g, m, 135) && !shutBetween(m.f, g.x, m.x)).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
      if (prey) {
        m.prey = prey; m.dir = prey.x < m.x ? -1 : 1;
        if (near(prey, m, 20)) {
          if (prey.has === 'garlic' && m.kind === 'wolf') { m.flee = 5; m.dir *= -1; m.wind = 0; if (!--prey.uses) prey.has = null; tell('garlic', m); return; }
          if (prey.has === 'candle' && m.kind === 'mummy') { prey.has = null; hit(m, 99); tell('burn', m); return; }
        }
        if (m.wind) { m.doing = 'wind'; if ((m.wind -= dt) <= 0) { m.wind = 0; m.rest = 1.7; tell('swipe', m); if (near(prey, m, 22) && !prey.sore) hurt(prey, m.x); } return; }
        if (m.rest) { m.doing = 'rest'; return; }
        const wall = things.find(t => t.big && !t.falling && t.f === m.f && (t.x - m.x) * m.dir > 0 && near(t, m, 17) && (prey.x - t.x) * m.dir > -4);
        if (wall) {
          m.doing = 'smash'; if ((m.smash += dt) > 0.6) { m.smash = 0; wall.hp -= kind.smash; tell('smash', wall); if (wall.hp <= 0) broken(wall, true); }
          return;
        }
        m.smash = 0;
        if (near(prey, m, 17)) { if (!prey.sore) { m.wind = kind.wind; tell('growl', m); } return; }
        step(m, m.dir * kind.chase * weak * dt); return;
      }
      m.wind = m.smash = 0;
      if (m.rest) { m.doing = 'rest'; return; }
      if ((m.turn -= dt) < 0) { m.turn = 3 + chance() * 4; m.dir *= -1; }
      if (Math.abs(m.x - m.home) > 100) m.dir = m.x < m.home ? 1 : -1;
      if (!step(m, m.dir * kind.walk * weak * dt)) m.dir *= -1;
    }
    function broken(t, inside) {
      things.splice(things.indexOf(t), 1); tell('broken', t);
      if (inside) { things.push({ kind: HOLDS[t.kind], f: t.f, x: t.x, y: level(t.f), falling: null, big: false }); tell('found', { x: t.x, y: t.y, kind: HOLDS[t.kind] }); }
    }
    function fall(t, dt) {
      const d = t.falling, was = t.y; d.vy += 620 * dt; t.y += d.vy * dt; t.x = Math.max(14, Math.min(W - 14, t.x + d.vx * dt));
      for (let f = FLOORS - 1; f >= 0; f--) if (d.vy > 0 && was <= level(f) + 0.01 && t.y >= level(f)) {
        const far = level(f) - d.from; t.y = level(f); t.f = f; t.falling = null;
        if (t.big && (d.thrown || far > 24)) {
          for (const m of monsters) if (m.f === f && near(m, t, 26)) hit(m, d.thrown ? 2 : 4, Math.sign(m.x - t.x) * 60);
          for (const g of here()) if (!g.stair && g.f === f && near(g, t, 13) && !g.sore) hurt(g, t.x);
          tell('crash', t); broken(t, false);
        } else tell('put', t);
        return;
      }
    }

    it.update = (dt, pad) => {
      if (it.over) return;
      it.time = Math.max(0, it.time - dt);
      if (it.charm && !(it.charm = Math.max(0, it.charm - dt))) { it.again = AGAIN; tell('faded'); }
      else if (it.again && !(it.again = Math.max(0, it.again - dt))) tell('ready');
      for (const d of doors) if (d.shut && !(d.shut = Math.max(0, d.shut - dt))) tell('creak', d);
      count(dt, pad);
      for (const g of here()) guest(g, dt);
      for (const m of monsters) monster(m, dt);
      for (const t of [...things]) if (t.falling) fall(t, dt);
      if (!here().length || !it.time) { it.over = true; tell('over'); }
    };
    it.y = y; it.here = here; it.danger = g => monsters.some(m => m.prey === g && near(m, g, 70));
    return it;
  }
  const stars = g => (g.state === 'bed' ? Math.max(1, 1 + g.hearts + (g.scared ? 0 : 1)) : 1);
  return { W, H, RISE, FLOORS, BED, NIGHT, CHARM, AGAIN, STAIRS, HOLDS, KINDS, level, night, stars };
})());
