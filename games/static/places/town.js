'use strict';
// The town: a residential street that runs east into the main street. Everything here is simple scenery.
(() => {
  const { at, poly, flat, faceX, faceY, box, solid } = Iso;
  const GRASS = '#5f9f52', WALK = '#c3baa6', ROAD = '#5a5b66';

  // Repeatable speckle, so the ground looks the same every visit
  const speck = (x, y, n) => { const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return s - Math.floor(s); };
  function tile(g, kind, x, y, dash) {
    if (kind === 'grass') {
      flat(g, x, y, x + 1, y + 1, 0, GRASS);
      for (let n = 0; n < 5; n++) { const [sx, sy] = at(x + speck(x, y, n), y + speck(x, y, n + 9)); g.fillStyle = n % 2 ? '#74b563' : '#4d8a45'; g.fillRect(Math.round(sx), Math.round(sy) - 1, 1, 2); }
    } else if (kind === 'walk') {
      flat(g, x, y, x + 1, y + 1, 0, '#a59c89');
      flat(g, x + 0.05, y + 0.05, x + 1, y + 1, 0, WALK);
    } else {
      flat(g, x, y, x + 1, y + 1, 0, ROAD);
      if (dash === 'x') flat(g, x + 0.2, y + 0.45, x + 0.8, y + 0.55, 0, '#e2c65a');
      if (dash === 'y') flat(g, x + 0.45, y + 0.2, x + 0.55, y + 0.8, 0, '#e2c65a');
    }
  }
  const groundOf = (w, d, pad, kind) => g => {
    for (let x = -pad; x < w + pad; x++) for (let y = -pad; y < d + pad; y++) { const [type, dash] = kind(x, y); tile(g, type, x, y, dash); }
  };

  const pane = (g, x, y, w, h, trim) => {
    g.fillStyle = trim; g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = '#7fb4cf'; g.fillRect(x, y, w, h);
    g.fillStyle = '#b9dcea'; g.fillRect(x, y, w >> 1, h >> 1);
    g.fillStyle = trim; g.fillRect(x + (w >> 1), y, 1, h);
  };
  const door = (g, x, h, color) => {                 // on the wall's bottom edge, see DOOR in place.js
    const top = h - DOOR.h, r = (c, dx, dy, w, k) => { g.fillStyle = c; g.fillRect(x + dx, top + dy, w, k); };
    r('#2c2430', 0, 0, DOOR.w, DOOR.h); r(color, 2, 2, DOOR.w - 4, DOOR.h - 2);
    for (const [dy, k] of [[6, 20], [31, 21]]) { r('rgba(16,16,40,.3)', 5, dy, 14, k); r('rgba(255,255,255,.18)', 6, dy + 1, 13, k - 1); r(color, 6, dy + 1, 12, k - 2); }
    r('#f0d070', 18, 28, 2, 3);
  };

  // One of Houses (cast.js), facing the street
  function house({ x, door: doorX, floors, wall, side, roof, line: roofLine }) {
    const y = 0, w = 5, d = 3, tall = 22 + floors * 54, rise = 38, mid = y + d / 2, front = y + d, trim = '#f4efe0';
    return solid(x, y, w, d, tall + rise, g => {
      faceX(g, x + w, y, front, 0, tall, (p, pw, ph) => { p.fillStyle = side; p.fillRect(0, 0, pw, ph); for (let f = 0; f < floors; f++) pane(p, (pw >> 1) - 7, ph - 50 - f * 54, 14, 22, trim); });
      poly(g, [at(x + w, front, tall), at(x + w, y, tall), at(x + w, mid, tall + rise)], side);
      faceY(g, x, x + w, front, 0, tall, (p, pw, ph) => {
        p.fillStyle = wall; p.fillRect(0, 0, pw, ph);
        p.fillStyle = side; for (let j = 5; j < ph; j += 5) p.fillRect(0, j, pw, 1);
        const at = (doorX - x) * 16 + 8 - DOOR.w / 2;
        for (let f = 0; f < floors; f++) for (const px of [6, pw - 22]) pane(p, px, ph - 50 - f * 54, 16, 22, trim);
        for (let f = 1; f < floors; f++) pane(p, at + 4, ph - 50 - f * 54, 16, 22, trim);
        door(p, at, ph, '#4f7f6a');
      });
      for (let i = 0; i < 8; i++) {
        const a = i / 8, b = (i + 1) / 8, edge = k => front + 0.3 + (mid - front - 0.3) * k, high = k => tall - 6 + (rise + 6) * k;
        poly(g, [at(x - 0.1, edge(a), high(a)), at(x + w + 0.2, edge(a), high(a)), at(x + w + 0.2, edge(b), high(b)), at(x - 0.1, edge(b), high(b))], i % 2 ? roof : roofLine);
      }
    });
  }
  // Someone else's front door. door: the x of its tile
  const knock = ({ initials }, door, id) => place => {
    const age = Today.age(id);
    if (!Today.around(id)) { place.say(age < 0 ? 'NOBODY ANSWERS.' : age < 1 ? '"SHH! THE BABY IS ASLEEP."' : '"SHH! ' + initials + ' IS TAKING A NAP."'); return; }
    if (Friend.host() === id) { Friend.visit(); return; }      // everyone's welcome (places/friend.js)
    const who = People.behind(door), { has: { console }, machine } = Today.world.cast[id];
    if (machine === 'master-plan' && Today.year < console + 3 && who.includes(initials)) { place.say('"IT IS ' + initials + '. THERE IS A SNAIL IN MY GAME MACHINE!"'); return; }
    place.say(who.includes(initials) ? '"IT IS ' + initials + '. HOLD ON, I CAN\'T PAUSE THIS!"' : who.length ? '"' + initials + ' IS OUT. WE ARE JUST WATCHING TV."' : 'NOBODY ANSWERS. THE MAILBOX SAYS "' + initials + '."');
  };
  const hedge = (x, y, w, d) => solid(x, y, w, d, 17, g => {
    box(g, x + 0.1, y + 0.1, x + w - 0.1, y + d - 0.1, 0, 17, { top: '#5fa653', x: '#2f6b3d', y: '#3f8247' });
    for (let n = 0; n < w * d * 9; n++) { const [sx, sy] = at(x + 0.2 + speck(x, n, 1) * (w - 0.4), y + 0.2 + speck(n, y, 2) * (d - 0.4), 17); g.fillStyle = n % 2 ? '#7cc06a' : '#4a8f4a'; g.fillRect(Math.round(sx), Math.round(sy), 2, 1); }
  });
  const tree = (x, y) => solid(x, y, 1, 1, 94, g => {
    const [sx, sy] = at(x + 0.5, y + 0.5);
    shadow(g, sx, sy, 16);
    g.fillStyle = '#5d4030'; g.fillRect(sx - 3, sy - 40, 7, 41); g.fillStyle = '#7d5a40'; g.fillRect(sx - 3, sy - 40, 3, 40);
    for (const [dx, dy, r, c] of [[0, -58, 22, '#2f6b3d'], [-2, -63, 19, '#3f8a4a'], [-6, -70, 10, '#62ad58']]) {
      g.fillStyle = c;
      for (let j = -r; j <= r; j++) { const half = Math.round(Math.sqrt(r * r - j * j)) - (j & 1); g.fillRect(sx + dx - half, sy + dy + j, half * 2, 1); }
    }
  });
  const barricade = (x, y, w, d) => solid(x, y, w, d, 26, g => {
    const stripes = (p, pw) => { for (let i = 0; i < pw; i++) for (let j = 0; j < 8; j++) { p.fillStyle = (i + j) % 12 < 6 ? '#e8703a' : '#f4efe0'; p.fillRect(i, j, 1, 1); } };
    if (w > d) { box(g, x, y + 0.45, x + w, y + 0.6, 17, 25, { top: '#f4efe0', x: '#b8522a', y: stripes }); for (let i = 0; i < w; i += 2) box(g, x + i + 0.4, y + 0.45, x + i + 0.55, y + 0.6, 0, 17, { top: '#777', x: '#555', y: '#777' }); }
  });

  // ---- residential street: homes on the north side, road along x ----
  {
    const w = 31, d = 12;
    const kind = (x, y) => y < 3 || y > 10 ? ['grass'] : y === 3 ? [Houses.some(h => h.door === x) ? 'walk' : 'grass'] : y === 4 || y === 10 ? ['walk'] : ['road', y === 7 ? 'x' : ''];
    // Someone whose story starts while the arcade is closed finds little to do in town. Once they've seen the main street and come back, GOAT has an idea. It's in the journal too
    function bored(place) {
      const { me, you, buildings } = Today.world, closed = town => town.arcade.use !== 'arcade';
      if (!Goat.met || !you.knows.strolled || you.knows.bored || !closed(buildings) || !closed(History.at(Stories[me].year).buildings)) return;
      Today.did({ did: 'bored' }); place.talk('THIS TOWN ISN\'T VERY MUCH FUN RIGHT NOW. PERHAPS WE SHOULD SLEEP FOR A FEW YEARS.');
    }
    Places.residential = Place(me => {               // the player's own door opens. the others are knocked on
      const others = Object.entries(Cast).filter(([id, { house }]) => id !== me && house !== null).map(([id, it]) => ({ ...it, id, x: Houses[it.house].door }));
      return {
        w, d, pad: 24, back: GRASS, fade: { from: w - 2, to: w + 2 },
        arrive: bored,
        ground: groundOf(w, d, 24, kind),
        solids: [
          hedge(0, 0, 1, 11), tree(1, 1), house(Houses[0]),
          tree(8, 0), tree(9, 2), house(Houses[1]), tree(17, 0), tree(18, 2),
          house(Houses[2]), tree(26, 0), tree(28, 2), hedge(0, 11, w, 1),
        ],
        things: others.map(it => ({ x: it.x, y: 2, dir: 3, label: 'KNOCK', act: knock(it, it.x, it.id) })),
        doors: others.map(({ x }) => ({ x, y: 2, dir: 3, inside: '#e0aa5a' })),
        exits: [...(Cast[me].house === null ? [] : [{ x: Houses[Cast[me].house].door, y: 2, dir: 3, to: 'home', at: [5, 8, 3], door: true }]), ...[4, 5, 6, 7, 8, 9, 10].map(y => ({ x: w, y, dir: 0, to: 'mainStreet', at: [2, y + 10, 0] }))],
      };
    }, () => Today.world.me);
  }

  // ---- main street: shops on the west side, road along y ----
  {
    const w = 14, d = 38, STROLL = 12;               // STROLL: after this many steps, or going in somewhere, they've seen the main street
    let steps = 0;                                   // how many they had taken here when they came
    const kind = (x, y) => x < 4 ? (y >= 15 && y <= 19 ? ['road', y === 17 ? 'x' : ''] : y === 14 || y === 20 ? ['walk'] : ['grass'])
      : x < 6 || x === 11 || x === 12 ? ['walk'] : x < 11 ? ['road', x === 8 ? 'y' : ''] : ['grass'];

    const shop = (y, deep, tall, wall, side, paint) => solid(0, y, 4, deep, tall + 6, g => {
      box(g, 0, y, 4, y + deep, 0, tall, { top: '#6d6a75', x: (p, pw, ph) => { p.fillStyle = wall; p.fillRect(0, 0, pw, ph); paint(p, pw, ph); }, y: side });
      flat(g, 0.2, y + 0.2, 3.8, y + deep - 0.2, tall, '#57545f');
    });
    const studio = shop(1, 5, 116, '#c9785a', '#93513f', (p, w, h) => {
      p.fillStyle = '#a9614a'; for (let j = 0; j < h; j += 4) for (let i = j % 8 ? 0 : 4; i < w; i += 8) p.fillRect(i, j, 1, 4);
      for (const x of [7, 32, 57]) pane(p, x, 10, 16, 22, '#efe6cf');
      p.fillStyle = '#efe6cf'; p.fillRect(6, 40, w - 12, 13); Font.draw(p, 'GAME STUDIO', w / 2, 44, '#2c2430', 1, 0.5);
      for (const x of [6, 58]) pane(p, x, h - 48, 16, 26, '#efe6cf');
      door(p, 28, h, '#4f7f6a');
    });
    const words = (p, sign, w, color) => {
      const lines = sign.split('/');               // | 1: the wall slopes at every other pixel, and this puts that between the dots of a letter
      lines.forEach((line, i) => Font.draw(p, line, Math.round((w - Font.width(line, 2)) / 2) | 1, lines.length > 1 ? 19 + i * 12 : 25, color, 2));
    };
    const upstairs = (p, h, color) => {              // the door to the stairs, to the place over the arcade. on tile UPSTAIRS
      door(p, 12, h, color); p.fillStyle = '#f0d070'; p.fillRect(14, h - 54, 20, 16); p.fillStyle = '#2c2430'; p.fillRect(15, h - 53, 18, 14); p.fillStyle = '#f0d070'; Font.draw(p, 'UP', 17, h - 51, '#f0d070', 2); for (const y of [51, 47]) p.fillRect(29, h - y, 2, 2);   // a square P: the round one looks like an F on this slope
    };
    const arcadeSaying = sign => shop(21, 6, 128, '#3d3566', '#292447', (p, w, h) => {
      p.fillStyle = '#4a4180'; for (let j = 6; j < 58; j += 8) p.fillRect(0, j, w, 2);
      p.fillStyle = '#17132c'; p.fillRect(3, 16, w - 6, 28);
      p.fillStyle = '#ff5fa2'; p.fillRect(3, 16, w - 6, 2); p.fillRect(3, 42, w - 6, 2); p.fillRect(3, 16, 2, 28); p.fillRect(w - 5, 16, 2, 28);
      words(p, sign, w, '#5ff0e0');
      for (let i = 0; i < w; i += 8) { p.fillStyle = i % 16 ? '#5ff0e0' : '#ff5fa2'; p.fillRect(i, 57, 8, 6); p.fillRect(i + 1, 63, 6, 1); }
      upstairs(p, h, '#6a5aa8');
      for (const [x, k] of [[73, 18]]) {
        p.fillStyle = '#17132c'; p.fillRect(x, h - 54, k, 42); p.fillStyle = '#2a2550'; p.fillRect(x + 1, h - 53, k - 2, 40);
        p.fillStyle = '#4a4380'; for (let i = 0; i < 10; i++) p.fillRect(x + 3 + i, h - 38 - i, 3, 1);
      }
      door(p, 44, h, '#ff5fa2');
      p.fillStyle = '#2a2550'; p.fillRect(49, h - 51, 14, 20);
    });
    const storeSaying = sign => shop(21, 6, 128, '#f0b0cc', '#b87898', (p, w, h) => {      // the same building in new clothes
      const r = (c, x, y, k, j) => { p.fillStyle = c; p.fillRect(x, y, k, j); };
      for (let j = 8; j < h; j += 14) for (let i = j % 28 ? 4 : 14; i < w; i += 20) r('#f8c8dc', i, j, 6, 2);
      r('#ffffff', 2, 15, w - 4, 30); r('#7a5ad8', 3, 16, w - 6, 28); words(p, sign, w, '#ffe08a');
      for (let i = 0; i < w; i += 8) { r(i % 16 ? '#ffffff' : '#38b8b8', i, 56, 8, 9); r(i % 16 ? '#d8d4e0' : '#258a8a', i, 63, 8, 2); }      // an awning
      for (const [x, k, shirt, skirt] of [[73, 18, '#38b8b8', '#7a5ad8']]) {
        r('#ffffff', x, h - 54, k, 42); r('#7fb4cf', x + 1, h - 53, k - 2, 40); r('#b9dcea', x + 1, h - 53, (k >> 1) - 1, 16);
        for (let m = x + 9; m < x + k; m += 16) { r('#e4ddd0', m - 2, h - 46, 4, 5); r(shirt, m - 5, h - 40, 10, 9); r(skirt, m - 3, h - 31, 6, 4); r(skirt, m - 5, h - 27, 10, 6); r('#e4ddd0', m - 2, h - 21, 1, 7); r('#e4ddd0', m + 1, h - 21, 1, 7); }
      }
      upstairs(p, h, '#c06a94'); door(p, 44, h, '#7a5ad8'); r('#b9dcea', 49, h - 51, 14, 20);
    });
    // The video game store. open: or else it's empty, with paper on the windows. old: before the crash, with other things in the window
    const gameStore = (open, sign, old) => shop(8, 5, 104, open ? '#2c3f8c' : '#7c7a88', open ? '#1c2a62' : '#565462', (p, w, h) => {
      const r = (c, x, y, k, j) => { p.fillStyle = c; p.fillRect(x, y, k, j); };
      if (open) { for (let j = 4; j < h; j += 8) for (let i = j % 16 ? 2 : 6; i < w; i += 8) r('#3a50a4', i, j, 2, 2); } else for (let j = 5; j < h; j += 6) r('#716f7d', 0, j, w, 1);
      r('#101018', 5, 6, w - 10, 30); r(open ? '#ffcf5a' : '#d8d4c4', 6, 7, w - 12, 28);
      sign.split('/').forEach((line, i) => Font.draw(p, line, Math.round((w - Font.width(line, 2)) / 2) | 1, 10 + i * 12, open ? '#c8283c' : '#5a5868', 2));
      if (open) for (let i = 0; i < w; i += 8) { r(i % 16 ? '#ffffff' : '#d8483c', i, 41, 8, 7); r(i % 16 ? '#d0d0dc' : '#a03028', i, 46, 8, 2); }
      for (const x of [5, 57]) {
        r('#101018', x, h - 48, 18, 32); r(open ? '#7fb4cf' : '#cbbf9c', x + 1, h - 47, 16, 30);
        if (!open) { r('#b8ac8a', x + 1, h - 38, 16, 1); r('#b8ac8a', x + 9, h - 47, 1, 30); continue; }
        r('#b9dcea', x + 1, h - 47, 16, 9); r('#e8dcc0', x + 1, h - 21, 16, 4);
        if (old && x < 30) { r('#101018', x + 3, h - 28, 12, 7); r('#a86a38', x + 3, h - 24, 12, 2); r('#c8ccd8', x + 5, h - 27, 1, 2); r('#c8ccd8', x + 12, h - 27, 1, 2); r('#2f7a48', x + 5, h - 37, 8, 8); r('#c87a28', x + 7, h - 36, 5, 5); r('#ffcf5a', x + 8, h - 35, 3, 3); }
        else if (old) { r('#8a5a34', x + 3, h - 37, 13, 16); r('#101018', x + 5, h - 35, 9, 9); r('#f08040', x + 8, h - 32, 3, 3); }
        else if (x < 30) { r('#23232e', x + 3, h - 27, 12, 6); r('#d8483c', x + 3, h - 25, 12, 1); r('#f4f1e4', x + 5, h - 36, 8, 7); r('#d8483c', x + 6, h - 34, 6, 2); } else { r('#dcd2b8', x + 4, h - 36, 11, 10); r('#2c2a8a', x + 5, h - 35, 9, 7); r('#a8a8ff', x + 6, h - 34, 4, 1); r('#aea48a', x + 3, h - 25, 13, 4); }
      }
      door(p, 28, h, open ? '#d8483c' : '#5a5868'); if (open) r('#b9dcea', 33, h - 51, 14, 20);
    });
    const FRONT = { 'clothing store': storeSaying }, fronts = {}, front = () => { const { use, sign } = Today.world.buildings.arcade; return fronts[use + sign] = fronts[use + sign] || (FRONT[use] || arcadeSaying)(sign); };
    const arcade = { ...front(), draw(g) { front().draw(g); } };      // it changes with the years
    const shops = {}, shopNow = () => { const { use, sign, stock } = Today.world.buildings.gameStore; return shops[use + sign] = shops[use + sign] || gameStore(use === 'game store', sign, stock !== 'systems'); }, games = { ...shopNow(), draw(g) { shopNow().draw(g); } };
    const warehouse = shop(29, 7, 104, '#8a98a4', '#5a6670', (p, w, h) => {
      const r = (c, x, y, k, j) => { p.fillStyle = c; p.fillRect(x, y, k, j); };
      for (let i = 0; i < w; i += 6) { r('#98a6b2', i, 0, 3, h); r('#74818c', i + 5, 0, 1, h); }
      r('#3a4048', 6, 10, w - 12, 19); r('#d8b83a', 7, 11, w - 14, 17); Font.draw(p, 'WAREHOUSE', w / 2 | 1, 15, '#23262c', 2, 0.5);
      r('#3a4048', 70, h - 62, 38, 62); for (let j = h - 60; j < h; j += 5) { r('#b8bcc4', 72, j, 34, 4); r('#8a9098', 72, j + 3, 34, 1); }                    // the big door, for trucks
      for (let i = 0; i < 38; i++) r((i >> 2) % 2 ? '#d8b83a' : '#23262c', 70 + i, h - 66, 1, 4);
      pane(p, 12, h - 50, 20, 16, '#4a5058'); r('#a06a48', 36, 36, 2, 14); r('#a06a48', 100, 30, 1, 9);
      door(p, 44, h, '#5a6a7a');
    });
    const solids = [studio, games, arcade, warehouse, barricade(4, 0, 9, 1), barricade(4, d - 1, 9, 1), hedge(13, 0, 1, d)], stairs = Object.keys(Cast).find(id => Cast[id].house === null);
    Places.mainStreet = Place(({ mine, open }) => ({      // mine: the player lives upstairs. open: the video game store is
      arrive(place) { steps = place.player.steps; },
      left(to) { if (to !== 'residential' || Places.mainStreet.player.steps - steps >= STROLL) Today.did({ did: 'strolled' }); },
      w, d, pad: 24, back: GRASS, fade: { from: 3, to: -6 },
      ground: groundOf(w, d, 24, kind),
      open: (x, y) => x >= 4 || x >= 2 && y >= 14 && y <= 20,      // the side road goes a little way back between the shops
      solids,
      things: [...(mine ? [] : [{ x: 3, y: UPSTAIRS, dir: 2, label: 'KNOCK', act: knock(Cast[stairs], 3, stairs) }]), ...(open ? [] : [{ x: 3, y: 10, dir: 2, label: 'LOOK', act: place => place.say('IT IS EMPTY IN THERE. THE SIGN SAYS "FOR RENT."') }])],
      doors: [{ x: 3, y: 23, dir: 2, inside: '#1c1838' }, { x: 3, y: 3, dir: 2, inside: '#e8dcb4' }, ...(open ? [{ x: 3, y: 10, dir: 2, inside: '#f4ecd0' }] : []), ...(mine ? [] : [{ x: 3, y: UPSTAIRS, dir: 2, inside: '#e0aa5a' }])],
      exits: [
        ...(mine ? [{ x: 3, y: UPSTAIRS, dir: 2, to: 'loft', at: [6, 7, 3], door: true }] : []),
        { x: 3, y: 23, dir: 2, to: 'arcade', at: [14, 6, 2], door: true },
        { x: 3, y: 3, dir: 2, to: 'studio', at: [12, 5, 2], door: true },
        ...(open ? [{ x: 3, y: 10, dir: 2, to: 'gameStore', at: [11, 5, 2], door: true }] : []),
        { x: 3, y: 32, dir: 2, to: 'warehouse', at: [16, 6, 2], door: true },
        ...[14, 15, 16, 17, 18, 19, 20].map(y => ({ x: 1, y, dir: 2, to: 'residential', at: [30, y - 10, 2] })),
      ],
    }), () => ({ mine: Cast[Today.world.me].house === null, open: Today.world.buildings.gameStore.use === 'game store' }));
  }
})();
