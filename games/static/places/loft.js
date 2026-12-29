'use strict';
// The place over the arcade, up the stairs from the main street, where the arcade savior lives (cast.js). It has some of the same furniture as a bedroom (places/home.js),
// and a cabinet that somebody threw out. GOAT is stuck in that one.
(() => {
  const { at, flat, faceX, faceY, box, solid } = Iso, { shell, outside, calendarAt, openCalendar, bedIn, night, shelf, lookAtShelf, SHELF_Y, mine, missing } = Furniture;
  const W = 12, D = 8, EXIT_X = 6, CAL_X = 8, OLD_X = 10;
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, say = text => place => place.say(text);

  function ground(g) {
    for (let y = 0; y < D; y++) for (let n = 0; n < 2; n++) {
      flat(g, 0, y + n / 2, W, y + n / 2 + 0.5, 0, ['#5e4a46', '#574440', '#64504a', '#5a4642'][(y * 2 + n) * 3 % 4]);
      for (let x = (y * 5 + n * 3) % 4 + 1; x < W; x += 4) flat(g, x, y + n / 2, x + 0.06, y + n / 2 + 0.5, 0, '#43332f');
    }
    flat(g, 3, 3.2, 8, 6.2, 0, '#2c2a4a'); flat(g, 3.15, 3.35, 7.85, 6.05, 0, '#5ff0e0'); flat(g, 3.22, 3.42, 7.78, 5.98, 0, '#2c2a4a');      // a dark rug with a glowing line
    for (let n = 0; n < 4; n++) flat(g, 3.8 + n, 4.2, 4.3 + n, 5.2, 0, ['#ff5fa2', '#ffcf5a', '#5ff0e0', '#7a8cff'][n]);
    shell(g, W, D, (p, w, h) => {
      r(p, '#9a5a4c', 0, 0, w, h);
      for (let j = 0; j < h; j += 6) { r(p, '#7e463c', 0, j, w, 1); for (let i = j % 12 ? 0 : 7; i < w; i += 14) { r(p, '#7e463c', i, j, 1, 6); if ((i * 7 + j * 3) % 11 < 3) r(p, '#aa6a58', i + 1, j + 1, 13, 5); } }      // bricks
      r(p, '#4a3a4a', 0, h - 6, w, 6);
    }, '#43333c');
    faceX(g, 0, 0.75, 2.75, 38, 34, outside);
    faceY(g, 3.3, 4.8, 0, 50, 24, (p, w, h) => { r(p, '#17132c', 0, 0, w, h); r(p, '#ff5fa2', 1, 1, w - 2, 1); r(p, '#ff5fa2', 1, h - 2, w - 2, 1); Font.draw(p, 'END', w / 2, 5, '#5ff0e0', 1, 0.5); Font.draw(p, 'LINE', w / 2, 14, '#5ff0e0', 1, 0.5); });
    flat(g, EXIT_X, D - 1, EXIT_X + 1, D, 0, '#6a4a7a'); flat(g, EXIT_X + 0.1, D - 0.9, EXIT_X + 0.9, D - 0.1, 0, '#8a68a0');
  }
  const pizza = solid(10, 5, 1, 1, 34, g => {
    box(g, 10.1, 5.1, 10.9, 5.9, 0, 14, { top: '#8a5c34', x: '#4e2e1a', y: '#6a4024' });
    [[0, '#e8dcc0'], [1, '#d8ccb0'], [2, '#f0e4c8']].forEach(([n, c]) => box(g, 10.16 + n * 0.03, 5.18 - n * 0.02, 10.78 + n * 0.03, 5.8 - n * 0.02, 14 + n * 4, 18 + n * 4, { top: c, x: '#a89878', y: '#c0b090' }));
    const [x, y] = at(10.5, 5.47, 26); r(g, '#d8344a', x - 4, y - 2, 8, 4); r(g, '#f4e8a0', x - 2, y - 1, 4, 2);
  });
  const bed = bedIn('#35509a', '#1c2750', '#2a3f7c'), calendar = calendarAt(CAL_X);
  const set = Stations('loft', [
    { x: 5, y: 0, dir: 1, desk: mine, look: () => 'A GAME YOU WRITE AT NIGHT, WHEN THE STUDIO IS CLOSED. SO FAR IT HAS A NAME, "UNTITLED." EARN PIXELS TO MAKE PROGRESS ON YOUR PROJECT.', box: say(mine.about) },
    { x: OLD_X, y: 0, dir: 1, art: Machine.blank('#4a4a58', '#2c2c38', '#7c7e88', '#ff5fa2', 0), act: place => { if (Goat.met) place.say('IT WORKS NOW. SOMETHING WAS STUCK IN IT.'); else place.meetGoat(OLD_X + 0.5, 1.4, 40); } },
  ]);
  // Until GOAT is out, the old cabinet throws sparks now and then
  const restless = time => {
    const t = time % 2.6 / 0.9;
    return Goat.met || t > 1 ? [] : [{ x0: OLD_X, y0: 2, x1: OLD_X + 1, y1: 2.01, draw: g => Machine.sparks(g, ...at(OLD_X + 0.5, 1.6, 42), 0.7, t) }];
  };
  function lookDown(place) {
    const { use, sign, owner } = Today.world.buildings.arcade, name = sign.replace('/', ' ');
    place.say(owner === Today.world.me ? 'THE SIGN DOWN THERE SAYS "' + name + '." IT IS YOURS.' : use === 'arcade' ? 'THE GAMES ARE RIGHT DOWNSTAIRS. YOU CAN HEAR THEM THROUGH THE FLOOR.' : 'NOW THE SIGN SAYS "' + name + '." IT IS TOO QUIET DOWN THERE.');
  }

  Places.loft = Place({
    w: W, d: D, pad: 1, back: '#17131c', still: true, indoors: true, ground,
    solids: [bed, night, ...set.solids, shelf, pizza], moving: time => [calendar, ...restless(time)],
    things: [
      ...set.things,
      { x: CAL_X, y: -1, dir: 3, top: 84, label: 'CALENDAR', act: place => { if (missing()) place.say(missing()); else openCalendar(); } },
      ...[3, 4].map(x => ({ x, y: 0, dir: 3, top: 44, label: 'JOURNAL', act: () => Journal.open() })),
      ...[SHELF_Y, SHELF_Y + 1].map(y => ({ x: 0, y, dir: 2, label: 'SHELF', act: lookAtShelf })),
      { x: -1, y: 2, dir: 2, top: 78, label: 'LOOK', act: lookDown },
      ...[1, 2].map(x => ({ x, y: 2, label: 'SLEEP', top: 40, act: say('NOT TIRED. THERE ARE GAMES TO PLAY.') })),
      { x: 10, y: 5, label: 'EAT', top: 46, act: say('COLD PIZZA. THE BOTTOM BOX IS HOLDING UP THE OTHERS.') },
    ],
    exits: [{ x: EXIT_X, y: D, dir: 1, to: 'mainStreet', at: [4, UPSTAIRS, 0], unless: missing }],
  });
})();
