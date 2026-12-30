'use strict';
// The bad start. An ALLIN 01 doesn't always make contact with the game that's in it. Then the TV and its red light go on and off together, until the cartridge
// has been taken out and put back in, once or twice. One can also blow on it. Everyone knows that helps. It doesn't, and nothing here ever says so.
//   Contact.trouble(id, friend)   -> for Cabinet.open()'s before: (then) => the bad start, or null when there's none this time. id: the cartridge, or null
//                                    friend: optional, the initials of whoever is watching, who has advice
//   Contact.broken(id, friend, giveUp)    the same, for a machine that never starts. after a few tries friend goes to get a screwdriver, and giveUp() is called
// The very first start goes well, and the second one doesn't. After that it's one in three.
const Contact = (() => {
  const W = 256, H = 224, X = 128, DOOR = 158, IN = 0.45, WAIT = 1, FINE = 1.3, ODDS = 1 / 3;      // DOOR: the top of the opening. IN: how long it takes to put in. WAIT: from then until it's on. FINE: how long it's good news
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const INK = '#101018', PAPER = '#f4f1e4', PUFFS = ['PFFFT!', 'PFFFFFFFT!', 'PFFFT! PFFFT!', 'PFFT. NOW IT HAS SPIT ON IT.', 'YOU FEEL A LITTLE DIZZY.'];

  function trouble(id, friend) {
    if (!id || Cartridges.get(id).console !== 'allin') return undefined;
    return then => {
      const starts = (Save.read('starts') || 0) + 1; Save.write('starts', starts);
      return starts === 1 || starts > 2 && Math.random() >= ODDS ? null : start(id, friend, then);
    };
  }

  const broken = (id, friend, giveUp) => () => start(id, friend, null, giveUp);
  const ENOUGH = 2;                                  // how many tries until then

  function start(id, friend, then, giveUp) {
    let tries = giveUp ? Infinity : 1 + Math.floor(Math.random() * 2), puts = 0, over = false;   // how many times it still has to be put back. decided now, so blowing changes nothing
    let state = 'on', t = 0, time = 0, blown = 0, puff = 9, spots = [];      // 'on': in the machine, not working. 'out': in your hands. 'in': on its way back. 'fine': it works. 'enough': it never will, like this. puff: since the last breath
    const to = next => { state = next; t = 0; };
    function primary() {
      if (state === 'on' && t > 0.3) { to('out'); puff = 9; Sound.tone(260, 520, 0.12, 0.05); }
      else if (state === 'out' && t > 0.2) { to('in'); Sound.tone(140, 90, 0.08, 0.08); }
    }
    function blow() {
      if (state !== 'out' || puff < 0.5) return;
      blown++; puff = 0; Sound.hiss(0.4, 0.05);
    }
    const hit = (x, y) => spots.find(s => x >= s.x - 3 && x < s.x + s.w + 3 && y >= s.y - 4 && y < s.y + s.h + 4);

    // The words, over the TV's picture
    function say(g, text, y, color = PAPER) { for (const l of Font.wrap(text, 196)) { const w = Font.width(l) + 10; r(g, INK, X - w / 2, y - 4, w, 13); Font.draw(g, l, X, y, color, 1, 0.5); y += 12; } }
    function buttons(g) {
      const all = state === 'on' ? [['action', 'TAKE IT OUT', '#c8c4d8', primary]] : state === 'out' ? [['action', 'PUT IT IN', '#c8c4d8', primary], ['fire', 'BLOW ON IT', '#ff9a8a', blow]] : [];
      const key = name => (Input.touch ? 0 : Font.width(Input.name(name)) + 6), sizes = all.map(([name, text]) => Font.width(text) + key(name) + 10);
      let x = Math.round(X - (sizes.reduce((a, b) => a + b + 8, -8)) / 2); spots = [];
      all.forEach(([name, text, color, act], n) => {
        r(g, PAPER, x - 1, 205, sizes[n] + 2, 15); r(g, INK, x, 206, sizes[n], 13);
        if (key(name)) { r(g, color, x + 2, 208, key(name) - 2, 9); Font.draw(g, Input.name(name), x + 4, 210, INK); }
        Font.draw(g, text, x + key(name) + 5, 210, PAPER); spots.push({ x, y: 206, w: sizes[n], h: 13, act }); x += sizes[n] + 8;
      });
    }

    function draw(g) {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, lit = state === 'fine' || (state === 'on' || state === 'enough') && (calm || t % 1.2 < 0.6), inside = state !== 'out' && state !== 'in', dead = state === 'on' || state === 'enough';
      r(g, dead && lit ? '#8c94a4' : '#0a0a10', 0, 0, W, H);                       // all there is to see on TV: gray, and then not
      r(g, 'rgba(6,6,18,.3)', 0, 132, W, H);
      // the machine, up close
      for (let j = 0; j < 14; j++) r(g, '#dcd8d0', 38 - j, 132 + j, 180 + j * 2, 1);
      for (let i = 0; i < 9; i++) r(g, '#a8a49e', 166 + i * 5, 135, 2, 8);
      r(g, INK, 23, 146, 210, 54); r(g, '#c4c0ba', 24, 146, 208, 34); r(g, '#f0ece4', 24, 146, 208, 1); r(g, '#5a5860', 24, 180, 208, 19); r(g, '#3a3840', 24, 180, 208, 2);
      r(g, '#8a868c', 76, 150, 104, 28); r(g, '#08080e', 80, DOOR - 5, 96, 22);              // the opening, with its door up
      r(g, '#dcd8d0', 78, 148, 100, 5); r(g, '#f0ece4', 78, 148, 100, 1); r(g, '#a8a49e', 78, 152, 100, 1);
      for (const x of [52, 82]) { r(g, INK, x - 1, 185, 26, 9); r(g, '#c4c0ba', x, 186, 24, 7); r(g, '#f0ece4', x, 186, 24, 1); }
      if (lit) { r(g, 'rgba(255,70,50,.25)', 33, 184, 13, 11); r(g, 'rgba(255,70,50,.35)', 35, 186, 9, 7); } r(g, INK, 36, 187, 7, 5); r(g, lit ? '#ff4a34' : '#5a1a14', 37, 188, 5, 3);
      Font.draw(g, 'ALLIN 01', 208, 187, '#ff5a4a', 1, 0.5);
      if (inside) { r(g, '#a8a49e', 92, DOOR + 5, 72, 11); r(g, '#dcd8d0', 92, DOOR + 5, 72, 1); r(g, Cartridges.art(id).color, 98, DOOR + 8, 60, 5); }
      else {                                         // held up in front of it, or going in
        const k = state === 'in' ? Math.min(1, t / IN) : 0, rise = state === 'out' ? (1 - Math.min(1, t / 0.2)) ** 2 : 0, shake = puff < 0.4 && !calm ? Math.round(Math.sin(puff * 60)) : 0;
        if (k < 1) {
          g.save(); g.beginPath(); g.rect(0, 0, W, DOOR + 17); g.clip();
          Cartridges.front(g, id, X - 36 + shake, Math.round(40 + (k * k + rise) * 134)); g.restore();
        }
        if (puff < 0.6) {                            // a breath from the left, and what might be dust
          const far = puff / 0.6;
          for (let n = 0; n < 7; n++) r(g, 'rgba(244,241,228,' + (0.8 * (1 - far)).toFixed(2) + ')', 34 + far * 46 + n % 3 * 5, 104 + n * 4, 14 - n % 3 * 3, 1);
          for (let n = 0; n < 6; n++) r(g, '#c8b890', X + 34 + far * (18 + n * 9), 116 + n % 3 * 4 - far * (n * 3), 1, 1);
        }
      }
      if (state === 'on') { if (t > 0.6) { say(g, 'IT ISN\'T WORKING.', 40); if (friend) say(g, friend + ': "' + (blown ? 'BLOW ON IT HARDER.' : 'BLOW ON IT. THAT ALWAYS WORKS.') + '"', 60, '#ffcf5a'); } }
      else if (state === 'out') { if (blown && puff < 2) say(g, PUFFS[Math.min(PUFFS.length, blown) - 1], 20); }
      else if (state === 'fine') { say(g, 'IT WORKS!', 40, '#48e060'); if (friend) say(g, friend + ': "' + (blown ? 'SEE? I TOLD YOU.' : 'YOU FORGOT TO BLOW ON IT.') + '"', 60, '#ffcf5a'); }
      else if (state === 'enough') { say(g, 'IT STILL ISN\'T WORKING.', 40); if (t > 1) say(g, friend + ': "WAIT HERE. I\'LL GET A SCREWDRIVER."', 60, '#ffcf5a'); }
      buttons(g);
    }
    Sound.tone(90, 80, 0.2, 0.05);
    return {
      update(dt, pad) {
        const before = t; t += dt; time += dt; puff += dt;
        if (pad.hit.action && time > 0.3) primary(); else if (pad.hit.fire) blow();
        if (state === 'in') {
          if (before < IN && t >= IN) Sound.tone(220, 330, 0.08, 0.05);                      // pushed down, and on
          if (t >= WAIT) { tries--; puts++; to(giveUp && puts >= ENOUGH ? 'enough' : tries > 0 ? 'on' : 'fine'); if (tries > 0) Sound.tone(90, 80, 0.2, 0.05); else Sound.tone(520, 1040, 0.15, 0.05); }
        } else if (state === 'fine' && t >= FINE + (friend ? 0.9 : 0)) then();
        else if (state === 'enough' && t >= 3.6 && !over) { over = true; giveUp(); }
      },
      over: () => over,
      tap(x, y) { const s = hit(x, y); if (s) s.act(); else if (state === 'on') primary(); },
      point(x, y) { const s = hit(x, y); if (s) s.act(); return !s; },
      get words() { return { fire: state === 'out' ? 'BLOW' : '', action: state === 'on' ? 'TAKE' : state === 'out' ? 'PUT IN' : '' }; },
      draw,
    };
  }
  return { trouble, broken };
})();
