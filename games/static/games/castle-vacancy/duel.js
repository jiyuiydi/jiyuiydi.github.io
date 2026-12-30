'use strict';
// Castle Vacancy, the rules of the last fight: PEARL packed a whip, and came all this way to beat a vampire. She's a guest, so she should have a lovely time.
// So it's about the show, not about winning. Every trick is worth something, but less when it's the same one again. Once the show is as good as it gets, he
// has to let her hit him. It draws nothing and makes no sound: tell(what, details) says what happened.
//   duel(friends, tell)   friends: how many others are watching. they make everything worth more
Object.assign(CastleVacancy, (() => {
  const FLOOR = 196, LEFT = 14, RIGHT = 242, TOP = 58, FULL = 100, LIVES = 6, HEARTS = 4;
  const WORTH = { claw: 5, hit: 2, dodge: 4, swoop: 4, wind: 3 }, AGAIN = [1, 0.4, 0.05];      // hit: she hit him. AGAIN: how much of it is left when it was also one of the last two tricks, or both
  const REACH = 64, HIGH = 22, WINDUP = 0.42, BORED = 4;      // HIGH: how far above her feet the whip goes. BORED: seconds without a trick until the show gets worse
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function duel(friends = 0, tell = () => { }, chance = Math.random) {
    const me = { x: 200, y: FLOOR, face: -1, air: false, strike: 0, gust: 0, sore: 0, push: 0, moving: false, lives: LIVES };
    const she = { x: 46, y: FLOOR, vx: 0, vy: 0, dir: 1, doing: 'walk', t: 0, rest: 1.2, sore: 0, hearts: HEARTS, near: false, up: false };
    const it = { me, she, mints: [], show: 0, best: 0, last: [], quiet: 0, over: false, full: () => it.show >= FULL };
    let swooped = 0;

    function trick(kind) {
      const same = it.last.filter(k => k === kind).length, worth = WORTH[kind] * AGAIN[same] * (1 + friends * 0.15), was = it.full();
      it.last = [...it.last, kind].slice(-2); it.quiet = 0; it.show = Math.min(FULL, it.show + worth);
      tell('trick', { kind, same }); if (!was && it.full()) tell('full');
    }
    function struck() {                                      // she got him
      if (me.sore) return;
      const enough = it.full();
      me.lives--; me.sore = 1.3; me.push = (me.x < she.x ? -1 : 1) * 190; me.strike = 0;
      tell('struck'); if (!enough) trick('hit');
      if (enough || me.lives <= 0) { it.over = true; tell('over'); }
    }

    function count(dt, pad) {
      const speed = me.air ? 135 : 85;
      for (const n of ['strike', 'gust', 'sore']) me[n] = Math.max(0, me[n] - dt);
      if (pad.x) me.face = Math.sign(pad.x);
      me.moving = !!pad.x; me.x = clamp(me.x + (pad.x * speed + me.push) * dt, LEFT, RIGHT); me.push = Math.abs(me.push) < 5 ? 0 : me.push * Math.exp(-5 * dt);
      if (me.air) { me.y = Math.max(TOP, me.y + pad.y * speed * 0.85 * dt); if (me.y >= FLOOR - 4 && pad.y >= 0) { me.y = FLOOR; me.air = false; tell('land'); } }
      else if (pad.y < 0) { me.air = true; me.y -= 6; tell('bat'); }
      if (she.doing === 'down') return;
      const dx = she.x - me.x, dy = she.y - me.y;
      if (pad.hit.action && !me.strike && me.sore < 0.9) {
        me.strike = 0.3; tell('strike');
        if (dx * me.face > -8 && dx * me.face < 34 && Math.abs(dy) < 34 && !she.sore) {
          she.hearts--; she.sore = 1.5; she.doing = 'hurt'; she.vx = me.face * 75; she.vy = -130; tell('claw'); trick('claw');
          if (!she.hearts) { it.show *= 0.5; it.last = []; tell('faint'); }
        }
      }
      if (pad.hit.fire && !me.gust) {
        me.gust = 0.75; tell('gust');
        const blown = o => (o.x - me.x) * me.face > -8 && (o.x - me.x) * me.face < 105 && Math.abs(o.y - me.y) < 70;
        it.mints = it.mints.filter(m => { if (blown(m)) tell('puff', m); return !blown(m); });
        if (blown(she) && she.doing !== 'hurt') { she.doing = 'blown'; she.t = 0.55; she.vx = me.face * 150; trick('wind'); }
      }
      swooped = Math.max(0, swooped - dt);                   // close over her head, but not into her
      if (me.air && me.moving && !swooped && !me.sore && Math.abs(dx) < 12 && dy > 26 && dy < 58) { swooped = 1.6; trick('swoop'); }
    }

    const reach = () => { const d = (me.x - she.x) * she.dir, y = she.y - HIGH; return d > -10 && d < REACH && (me.air ? Math.abs(me.y - 8 - y) < 13 : me.y - 40 < y); };
    function pearl(dt) {
      she.sore = Math.max(0, she.sore - dt); she.rest = Math.max(0, she.rest - dt); she.t = Math.max(0, she.t - dt);
      const dx = me.x - she.x, far = Math.abs(dx), high = me.air && me.y < FLOOR - 42;
      if (she.y < FLOOR || she.vy < 0) {                     // once she's jumped, there's no changing her mind
        she.vy += 520 * dt; she.y += she.vy * dt; she.x = clamp(she.x + she.vx * dt, LEFT, RIGHT);
        if (she.y >= FLOOR) { she.y = FLOOR; she.vx = she.vy = 0; if (she.doing === 'hurt' && !she.hearts) { she.doing = 'down'; she.t = 3; } else { she.doing = 'walk'; she.up = false; she.rest = 0.35 + chance() * 0.4; } return; }
      }
      if (she.doing === 'down') { if (!she.t) { she.doing = 'walk'; she.hearts = HEARTS; she.sore = 1; she.rest = 1; it.quiet = 0; tell('again'); } return; }
      if (she.doing === 'hurt') return;
      if (she.doing === 'blown') { she.x = clamp(she.x + she.vx * dt, LEFT, RIGHT); she.vx *= Math.exp(-3 * dt); if (!she.t) { she.doing = 'walk'; she.vx = 0; she.rest = 0.3; } return; }
      if (she.doing === 'jump') { if (she.vy > -70) { she.doing = 'crack'; she.t = 0.2; she.hit = false; tell('crack'); } return; }
      if (she.doing === 'wind') { if (!she.t) { she.doing = 'crack'; she.t = 0.2; she.hit = false; tell('crack'); } return; }
      if (she.doing === 'crack') {
        if (!she.hit && !me.sore && reach()) { she.hit = true; struck(); }
        if (!she.t) { if (!she.hit && she.near && !me.sore) trick('dodge'); she.near = false; if (she.y >= FLOOR) { she.doing = 'walk'; she.rest = 0.4 + chance() * 0.6; } else she.doing = 'fall'; }
        return;
      }
      if (she.doing === 'fall') return;
      if (she.doing === 'toss') { if (!she.t) { const time = 1, y = me.y - 16; it.mints.push({ x: she.x + she.dir * 6, y: she.y - 26, vx: clamp(dx, -200, 200) / time, vy: (y - she.y + 26 - 260) / time }); tell('toss'); she.doing = 'walk'; she.rest = 0.8 + chance() * 0.6; } return; }
      if (dx) she.dir = Math.sign(dx);
      if (!she.rest) {
        if (high && far < 78) { she.doing = 'jump'; she.near = true; she.up = true; she.vy = -235; she.vx = she.dir * Math.min(60, far); tell('jump'); return; }
        if (!high && far < REACH + 8) { she.doing = 'wind'; she.near = true; she.t = WINDUP; tell('wind'); return; }
        if (far > 90 && chance() < dt * 1.6) { she.doing = 'toss'; she.t = 0.4; tell('rummage'); return; }
      }
      const way = far > 50 ? 1 : far < 24 ? -1 : 0; she.moving = !!way; she.x = clamp(she.x + she.dir * way * 40 * dt, LEFT, RIGHT);
    }

    it.update = (dt, pad) => {
      if (it.over) return;
      count(dt, pad); pearl(dt);
      for (const m of [...it.mints]) {
        m.vy += 520 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
        const hit = !me.sore && Math.abs(m.x - me.x) < 10 && (me.air ? Math.abs(m.y - me.y + 8) < 11 : m.y > me.y - 40);
        if (hit || m.y > FLOOR) { it.mints.splice(it.mints.indexOf(m), 1); tell('puff', m); if (hit) struck(); if (it.over) return; }
      }
      if (she.doing !== 'down' && !it.full()) { const was = it.quiet; it.quiet += dt; if (it.quiet > BORED) { it.show = Math.max(0, it.show - 4 * dt); if (was <= BORED) tell('yawn'); } }
    };
    it.stars = () => (it.show >= FULL ? 5 : it.show >= 75 ? 4 : it.show >= 50 ? 3 : it.show >= 25 ? 2 : 1);
    return it;
  }
  return { duel, FLOOR, FULL, LIVES, HEARTS, REACH, HIGH };
})());
