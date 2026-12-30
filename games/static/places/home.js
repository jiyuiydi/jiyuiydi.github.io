'use strict';
// Where the player lives, in whichever house that is (cast.js). They're much the same inside, but someone's story can add to it, see AtHome: a living room, with the calendar that sets the year, and a bedroom, with their own game on a PC, a journal, a shelf for mementos, and a magazine for as long as they're a child.
// The place over the arcade shares some of the furniture: Furniture has what it needs (places/loft.js).
//
//   AtHome[id] = { facts(w), room(facts) }   what's different in the living room of that one of the cast. facts: plain data out of the world, for Place().
//     room -> { solids, things, moving(time)?, arrive(place)?, tv: things in place of watching static, or null, wait?(): why the calendar and going out have to wait }
//     read?(place), sleep?(place)   optional: after reading the magazine in the bedroom, and what the bed does. sleep -> false: the usual, see sleep()
//     paper?()   is their own game still in a notebook, because there's no PC in the bedroom?
// Whoever isn't in it, and gets a game machine, has it in the living room with their games (places/games-at-home.js).
// They also meet GOAT in the bedroom.
const AtHome = {}, Furniture = {};
(() => {
  const { at, flat, faceX, faceY, box, solid } = Iso;
  const WALL = 86, W = 11, D = 9, DOOR_X = 5, BED_Y = 4, CAL_X = 2;      // the living room, its front door, and the way to the bedroom
  const BW = 9, BD = 8;                              // the bedroom. you come in from the right
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, WOOD = { top: '#bc8450', x: '#6a4024', y: '#a06a3c' };
  const say = text => place => place.say(text), missing = () => !Goat.met && 'I FEEL LIKE I\'M MISSING SOMETHING.', boxed = () => !Goat.met && !AtHome[Save.me];      // boxed: GOAT is still in the box on the desk

  // The bed goes to the next big change in town, and the paper says what it was
  function sleep(place) {
    const own = AtHome[Save.me], from = Today.year, next = Today.next;
    if (own && own.sleep && own.sleep(place)) return;
    if (missing()) place.say(missing());
    else if (!next) place.say('NOT TIRED. AND NOBODY KNOWS WHAT COMES AFTER THIS.');
    else Story.night(() => { Today.year = next; place.enter(3, 1, 1); Newspaper.since(from); }, next - from === 1 ? 'A YEAR LATER' : next - from + ' YEARS LATER');
  }

  function shell(g, w, d, paper, trim) {             // walls, and the edge of the floor
    faceY(g, 0, w, 0, 0, WALL, paper);
    faceX(g, 0, 0, d, 0, WALL, (p, pw, ph) => { paper(p, pw, ph); r(p, 'rgba(30,24,60,.18)', 0, 0, pw, ph); });
    flat(g, -0.25, -0.25, w, 0, WALL, trim); flat(g, -0.25, -0.25, 0, d, WALL, trim);
    faceY(g, 0, w, d, -8, 8, trim); faceX(g, w, 0, d, -8, 8, '#4e3a34');
  }
  const outside = (p, w, h) => {                     // a window
    r(p, '#f4efe0', 0, 0, w, h); r(p, '#8cc4e0', 2, 2, w - 4, h - 4); r(p, '#c4e4f0', 4, 5, 8, 2);
    for (let i = 2; i < w - 2; i++) { const k = 8 + Math.round(Math.sin(i * 0.7) * 3); r(p, '#5fa653', i, h - 2 - k, 1, k); }
    r(p, '#f4efe0', w / 2 - 1, 0, 2, h); r(p, '#f4efe0', 0, h >> 1, w, 2); r(p, '#d8ccb0', 0, h - 2, w, 2);
  };

  // ---- the calendar ----
  function openCalendar() {
    const PW = 196, PH = 112, buttons = [[-10, 10], [-1, 36], [1, 138], [10, 164]].map(([by, x]) => ({ by, x, y: 46, w: 22, h: 24 }));
    const from = Today.year; let corner = null, held = 0, pressed = null;
    const leave = () => { Sound.tone(500, 250, 0.1, 0.04); Engine.pop(); Newspaper.since(from); };      // going forward, there's all the news from in between
    const turn = by => { const was = Today.year; Today.year += by; if (Today.year !== was) Sound.hiss(0.05, 0.03); };
    const again = (before, now) => before === 0 || now > 0.4 && Math.floor(before / 0.07) !== Math.floor(now / 0.07);
    Sound.tone(420, 840, 0.12, 0.04);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (PW + 12), h / (PH + 20)) * 2) / 2 * (Math.min(w / PW, h / PH) > 5 ? 0.75 : 1)),
      update(dt) {
        if (['action', 'fire', 'cancel'].some(Input.hit)) { leave(); return; }
        const by = pressed ? pressed.by : { left: -1, right: 1, up: 10, down: -10 }[Input.direction()];
        if (!by) { held = 0; return; }
        if (again(held, held + dt)) turn(by);
        held += dt;
      },
      pointer(type, x, y) {
        if (type === 'up') { pressed = null; return; }
        if (type !== 'down' || !corner) return;
        x -= corner[0]; y -= corner[1];
        if (x < 0 || y < 0 || x >= PW || y >= PH) { leave(); return; }
        pressed = buttons.find(b => x >= b.x - 3 && x < b.x + b.w + 3 && y >= b.y - 6 && y < b.y + b.h + 6) || null; held = 0;
      },
      draw(g, w, h) {
        const x = Math.floor((w - PW) / 2), y = Math.floor((h - PH) / 2), mid = x + PW / 2;
        corner = [x, y];
        r(g, 'rgba(6,6,18,.7)', 0, 0, w, h);
        r(g, '#101018', x - 2, y - 2, PW + 4, PH + 4); r(g, '#f4f1e4', x, y, PW, PH); r(g, '#c83a3a', x, y, PW, 24);
        for (let i = 0; i < 8; i++) { r(g, '#101018', x + 26 + i * 20, y - 5, 4, 10); r(g, '#c8ccd4', x + 27 + i * 20, y - 4, 2, 8); }
        Font.draw(g, 'WHAT YEAR IS IT?', mid, y + 11, '#ffffff', 1, 0.5);
        Font.draw(g, '' + Today.year, mid, y + 48, '#101018', 4, 0.5);
        for (const b of buttons) {
          const can = b.by < 0 ? Today.year > Today.FIRST : Today.year < Today.LAST, down = b === pressed ? 1 : 0;
          if (!down) r(g, '#a8a498', x + b.x, y + b.y + 2, b.w, b.h);
          r(g, can ? '#35509a' : '#c0bcc8', x + b.x, y + b.y + down, b.w, b.h); Font.draw(g, (b.by < 0 ? '-' : '+') + Math.abs(b.by), x + b.x + b.w / 2, y + b.y + 10 + down, '#ffffff', 1, 0.5);
        }
        Font.draw(g, 'IN TOWN: ' + Today.world.buildings.arcade.sign.replace('/', ' '), mid, y + 82, '#c83a3a', 1, 0.5);
        Font.draw(g, Input.touch ? 'TAP OUTSIDE WHEN DONE' : Input.ways + ' TO CHANGE, ' + Input.name('action') + ' WHEN DONE', mid, y + 97, '#8a8698', 1, 0.5);
      },
    });
  }
  const calendarAt = X => ({
    x0: X, y0: -1, x1: X + 1, y1: 0,
    draw: g => faceY(g, X - 0.25, X + 1.25, 0, 34, 30, (p, w, h) => {
      r(p, '#8a8498', 0, 0, w, h); r(p, '#f8f4e8', 1, 1, w - 2, h - 2); r(p, '#c83a3a', 1, 1, w - 2, 7); r(p, '#ffffff', 5, 3, 1, 2); r(p, '#ffffff', w - 6, 3, 1, 2);
      Font.draw(p, '' + Today.year, w / 2, 11, '#23233a', 1, 0.5);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) r(p, j === 2 && i === 3 ? '#c83a3a' : '#b8b4c4', 4 + i * 3, 18 + j * 3, 2, 2);
    }),
  }), calendar = calendarAt(CAL_X);

  // ---- the living room ----
  const livingGround = house => g => {
    for (let y = 0; y < D; y++) for (let n = 0; n < 2; n++) {
      flat(g, 0, y + n / 2, W, y + n / 2 + 0.5, 0, ['#a87448', '#9e6a40', '#b07c4e', '#a47044'][(y * 2 + n) * 3 % 4]);
      for (let x = (y * 5 + n * 3) % 4 + 1; x < W; x += 4) flat(g, x, y + n / 2, x + 0.06, y + n / 2 + 0.5, 0, '#7e5230');
    }
    flat(g, 4, 1.2, 9, 5, 0, '#8a3a3a'); flat(g, 4.15, 1.35, 8.85, 4.85, 0, '#e8c88a'); flat(g, 4.3, 1.5, 8.7, 4.7, 0, '#a84a44');
    shell(g, W, D, (p, w, h) => {
      r(p, '#d8dcb8', 0, 0, w, h); for (let i = 4; i < w; i += 12) for (let j = 6 + i % 8; j < h - 8; j += 14) { r(p, '#b8c490', i, j, 1, 4); r(p, '#e0a070', i - 1, j - 2, 3, 2); r(p, '#f0c890', i, j - 2, 1, 1); }      // flowers
      r(p, '#f4efe0', 0, h - 7, w, 7); r(p, '#c8c0a8', 0, h - 7, w, 1);
    }, '#6e564c');
    faceY(g, 7.75, 9.75, 0, 34, 36, outside);
    faceX(g, 0, 1, 2.25, 44, 18, (p, w, h) => { r(p, '#8a5c34', 0, 0, w, h); r(p, '#a8d0e0', 2, 2, w - 4, h - 4); r(p, '#5fa653', 2, 11, w - 4, 5); r(p, house.wall, 6, 7, 8, 6); r(p, house.roof, 5, 5, 10, 3); });      // this very house
    faceX(g, 0, BED_Y + 0.5 - DOOR.w / 32, BED_Y + 0.5 + DOOR.w / 32, 0, DOOR.h, (p, w, h) => {                                      // a glimpse of the bedroom
      r(p, '#f4efe0', 0, 0, w, h); r(p, '#6a86b0', 2, 2, w - 4, h - 2); for (let i = 5; i < w - 2; i += 6) r(p, '#7c98c0', i, 2, 2, h - 2);
      r(p, 'rgba(16,16,40,.35)', 2, 2, w - 4, 5); r(p, 'rgba(16,16,40,.35)', w - 7, 2, 5, h - 2); for (let i = 2; i < w - 2; i++) r(p, '#4a5a8a', i, h - 5 - (i >> 2), 1, 5 + (i >> 2));
    });
    flat(g, DOOR_X, D - 1, DOOR_X + 1, D, 0, '#3f6f5a'); flat(g, DOOR_X + 0.1, D - 0.9, DOOR_X + 0.9, D - 0.1, 0, '#5a9078');         // doormat
  };
  const tvs = [0, 1, 2].map(n => solid(5, 0, 2, 1, 48, g => {
    box(g, 5.05, 0.1, 6.95, 0.85, 0, 13, WOOD); faceY(g, 5.15, 6.85, 0.85, 2, 9, (p, w, h) => { r(p, '#4e2e1a', 0, 0, w, h); r(p, '#a06a3c', w / 2 - 1, 0, 2, h); r(p, '#d8504a', 3, 5, 6, 3); r(p, '#4a80c0', 16, 4, 7, 4); });
    box(g, 5.2, 0.15, 6.8, 0.8, 13, 35, { top: '#8a5a34', x: '#4e2e1a', y(p, w, h) {
      r(p, '#7a4c2a', 0, 0, w, h); r(p, '#1a1820', 2, 2, 17, 17); r(p, '#c8b890', 20, 2, 4, 17); r(p, '#4e3a2a', 21, 4, 2, 2); r(p, '#4e3a2a', 21, 8, 2, 2); for (let j = 12; j < 18; j += 2) r(p, '#8a7a58', 21, j, 2, 1);
      for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) { const v = Math.abs(Math.sin(i * 12.9 + j * 78.2 + n * 37.7) * 43758.5) % 1 * 190 | 0; r(p, 'rgb(' + v + ',' + v + ',' + (v + 10) + ')', 3 + i, 3 + j, 1, 1); }
    } });
    const [ax, ay] = at(6, 0.4, 35); for (let k = 0; k < 11; k++) { r(g, '#b8bcc8', ax - (k * 0.7 | 0), ay - k, 1, 1); r(g, '#b8bcc8', ax + (k * 0.7 | 0), ay - k, 1, 1); }
  }));
  const tv = { ...tvs[0], draw: g => tvs[Math.floor(performance.now() / 90) % 3].draw(g) };
  const sofa = solid(5, 3, 3, 1, 34, g => {          // seen from behind: it faces the TV
    const c = { top: '#5a8ab0', x: '#2f5474', y: '#3f6c90' };
    box(g, 5.1, 3.05, 7.9, 3.65, 0, 13, c); box(g, 5.1, 3.6, 7.9, 3.95, 0, 26, c); box(g, 7.65, 3.05, 7.95, 3.95, 0, 19, c);
    for (const x of [6, 6.95]) faceY(g, x, x + 0.07, 3.95, 3, 21, '#2f5474');
  });
  const lamp = solid(10, 0, 1, 1, 62, g => {
    const [x, y] = at(10.5, 0.5); shadow(g, x, y, 7); r(g, '#4e3a2a', x - 4, y - 2, 9, 3); r(g, '#8a6a4a', x, y - 40, 1, 39);
    for (let j = 0; j < 14; j++) { const k = 5 + (j >> 1); r(g, j > 11 ? '#e8b060' : '#ffe0a0', x - k, y - 53 + j, k * 2 + 1, 1); r(g, '#fff4d0', x - k + 2, y - 53 + j, 3, 1); }
  });
  const table = solid(1, 6, 2, 1, 28, g => {         // breakfast
    for (const [x, y] of [[1.15, 6.15], [2.7, 6.15], [1.15, 6.75], [2.7, 6.75]]) box(g, x, y, x + 0.14, y + 0.12, 0, 15, WOOD);
    box(g, 1.03, 6.03, 2.97, 6.97, 15, 18, { top: '#f0e4c8', x: '#8a5c34', y: '#a87444' });
    box(g, 1.25, 6.2, 1.65, 6.4, 18, 32, { top: '#ffd860', x: '#b8782a', y(p, w, h) { r(p, '#f0a030', 0, 0, w, h); r(p, '#ffffff', 1, 2, w - 2, 3); r(p, '#c83a3a', 2, 8, 3, 3); } });
    const [x, y] = at(2.2, 6.55, 18); r(g, '#4a80c0', x - 5, y - 4, 11, 3); r(g, '#4a80c0', x - 3, y - 1, 7, 2); r(g, '#f8f4e8', x - 4, y - 5, 9, 1); r(g, '#f0a030', x - 2, y - 5, 2, 1); r(g, '#f0a030', x + 2, y - 5, 2, 1);
  });

  Places.home = Place(({ me, house, facts, games }) => {
    const own = facts ? AtHome[me].room(facts) : games ? GamesAtHome.room(games) : {}, busy = () => own.wait && own.wait();
    return {
    w: W, d: D, pad: 1, back: '#17131c', still: true, indoors: true, ground: livingGround(house), left: to => (to === 'bedroom' ? '' : Cabinet.drop()),
    solids: [tv, sofa, lamp, table, ...(own.solids || [])], moving: time => [calendar, ...(own.moving ? own.moving(time) : [])], arrive: own.arrive,
    things: [
      { x: CAL_X, y: -1, dir: 3, top: 84, label: 'CALENDAR', act: place => { const why = busy(); if (why) place.say(why); else openCalendar(); } },
      ...(own.things || []), ...(own.tv || [5, 6].map(x => ({ x, y: 0, dir: 3, label: 'WATCH', act: say('NOTHING ON BUT STATIC. YOU WATCH IT FOR A WHILE ANYWAY.') }))),
      ...[1, 2].map(x => ({ x, y: 6, label: 'EAT', act: say('CRUNCH. THE PRIZE AT THE BOTTOM OF THE BOX IS ALREADY GONE.') })),
    ],
    exits: [{ x: DOOR_X, y: D, dir: 1, to: 'residential', at: [house.door, 3, 1], unless: () => busy() || missing() }, { x: -1, y: BED_Y, dir: 2, to: 'bedroom', at: [BW - 1, BED_Y, 2], door: true }],
    };
  }, () => {
    const w = Today.world, { me } = w;
    return { me, house: Houses[Cast[me].house || 0], facts: AtHome[me] ? AtHome[me].facts(w) : null, games: AtHome[me] ? null : GamesAtHome.facts(w) };
  });

  // ---- the bedroom ----
  function bedGround(g) {
    for (let x = 0; x < BW; x++) for (let y = 0; y < BD; y++) {
      flat(g, x, y, x + 1, y + 1, 0, (x + y) % 2 ? '#4f6094' : '#55679e');
      const [sx, sy] = at(x + 0.5, y + 0.5); r(g, '#6c80b8', sx - 5, sy, 2, 1); r(g, '#6c80b8', sx + 4, sy + 2, 2, 1); r(g, '#435384', sx, sy - 3, 2, 1);
    }
    for (const [q, c] of [[1.5, '#e8b848'], [1.32, '#2c2a4a'], [1.18, '#d8604c'], [0.7, '#e8b848'], [0.5, '#2c2a4a']]) { const [cx, cy] = at(4.5, 5.2); for (let j = -q * 11; j <= q * 11; j++) { const half = Math.round(q * 22 * Math.sqrt(Math.max(0, 1 - (j / (q * 11)) ** 2))); r(g, c, cx - half, Math.round(cy + j), half * 2, 1); } }      // a round rug
    shell(g, BW, BD, (p, w, h) => {
      r(p, '#8aa4cc', 0, 0, w, h); for (let i = 0; i < w; i += 12) r(p, '#96b0d6', i, 0, 6, h);
      for (let i = 9; i < w; i += 24) { r(p, '#f4e8a0', i, 8 + i % 13, 1, 3); r(p, '#f4e8a0', i - 1, 9 + i % 13, 3, 1); }
      r(p, '#f4efe0', 0, h - 6, w, 6); r(p, '#c0c4cc', 0, h - 6, w, 1);
    }, '#5a5470');
    faceX(g, 0, 0.75, 2.75, 38, 34, outside);
    flat(g, BW - 1, BED_Y, BW, BED_Y + 1, 0, '#a87448');      // the living room's floor starts here
  }
  const bedIn = (cover, side, front) => solid(1, 0, 2, 3, 34, g => {
    box(g, 1.05, 0.05, 2.95, 0.25, 0, 32, WOOD); box(g, 1.1, 0.25, 2.9, 2.85, 0, 10, WOOD); box(g, 1.12, 0.27, 2.88, 2.8, 10, 16, { top: '#f4f1e4', x: '#c8c4d0', y: '#dcd8e0' });
    box(g, 1.35, 0.4, 2.65, 0.95, 16, 20, { top: '#ffffff', x: '#c8c4d0', y: '#e4e0e8' });
    box(g, 1.08, 1.15, 2.92, 2.84, 9, 18, { top: cover, x: side, y: front });
    for (let y = 1.15; y < 2.8; y += 0.56) flat(g, 1.08, y, 2.92, y + 0.14, 18, '#f0c060'); flat(g, 1.08, 1.15, 2.92, 1.3, 18, '#f4f1e4');
    box(g, 1.05, 2.82, 2.95, 2.97, 0, 20, WOOD);
  }), bed = bedIn('#c84a4a', '#8a2c34', '#a83a40');
  const night = solid(3, 0, 2, 1, 42, g => {         // the nightstand, with a clock and the journal
    box(g, 3.2, 0.1, 4.85, 0.8, 0, 17, WOOD); for (const x of [3.3, 4.1]) faceY(g, x, x + 0.65, 0.8, 9, 5, (p, w, h) => { r(p, '#bc8450', 0, 0, w, h); r(p, '#f0d070', w / 2 - 1, 2, 2, 1); });
    flat(g, 4, 0.18, 4.76, 0.72, 17, '#7a3040'); box(g, 4.04, 0.2, 4.72, 0.68, 17, 19, { top: '#f8f0dc', x: '#d8ccb0', y: '#e4d8bc' });      // open, with a pen and a red ribbon
    flat(g, 4.36, 0.2, 4.4, 0.68, 19, '#c8b898'); for (const x of [4.1, 4.46]) for (let j = 0; j < 3; j++) flat(g, x, 0.27 + j * 0.12, x + 0.2, 0.3 + j * 0.12, 19, '#8a84a0');
    flat(g, 4.6, 0.2, 4.66, 0.8, 19, '#c83a3a');
    box(g, 3.3, 0.3, 3.85, 0.6, 17, 24, { top: '#5a5464', x: '#23202c', y(p, w, h) { r(p, '#3a3644', 0, 0, w, h); r(p, '#ff5040', 1, 3, 2, 2); r(p, '#ff5040', 4, 2, 1, 3); r(p, '#ff5040', 6, 2, 2, 3); } });
  });
  const mine = {                                     // the player's own game is going to be made on this one
    about: 'AN EMPTY BOX. IT IS STILL WARM.', spine: '#c8c4b8',
    poster(p, w, h) {
      r(p, '#101018', 0, 0, w, h); r(p, '#1c2450', 1, 1, w - 2, h - 2); for (let i = 0; i < 14; i++) r(p, '#e8f0ff', 2 + i * 7 % 20, 2 + i * 11 % 31, 1, 1);
      r(p, '#f0a050', 7, 12, 10, 10); r(p, '#f0a050', 5, 14, 14, 6); r(p, '#ffd090', 8, 13, 4, 2); r(p, '#c06a3a', 7, 18, 10, 2); r(p, '#e8d8a0', 2, 17, 5, 1); r(p, '#e8d8a0', 17, 15, 5, 1); r(p, '#e8d8a0', 4, 16, 16, 1);
      Font.draw(p, 'SPACE', w / 2, h - 8, '#e8f0ff', 1, 0.5);
    },
    box(p, w, h) { r(p, '#f0ece0', 0, 0, w, h); r(p, '#d8d4c4', 0, h - 1, w, 1); Font.draw(p, '?', w / 2, 4, '#8a8698', 1, 0.5); },
    screen(p, w, h, n) { r(p, '#2c2a8a', 0, 0, w, h); r(p, '#a8a8ff', 1, 1, 7, 1); r(p, '#a8a8ff', 1, 3, 4, 1); if (n) r(p, '#a8a8ff', 1, 5, 2, 2); },
  };
  const PC_X = 5, pc = Stations('bedroom', [{
    x: PC_X, y: 0, dir: 1, desk: mine, look: () => 'THIS IS YOUR PROJECT: YOUR VERY OWN GAME. SO FAR IT HAS A NAME, "UNTITLED." EARN PIXELS TO MAKE PROGRESS ON YOUR PROJECT.',
    box: place => { if (boxed()) place.meetGoat(PC_X + 1.55, 0.4, 24); else place.say(Goat.met ? mine.about : 'AN EMPTY BOX. IT IS WAITING FOR SOMETHING.'); },
  }]);
  const notebook = Stations('bedroom', [{
    x: PC_X, y: 0, dir: 1, desk: { ...mine, paper: true }, look: () => 'THIS IS YOUR PROJECT: YOUR VERY OWN GAME, ALL IN A NOTEBOOK. SO FAR IT HAS A NAME, "UNTITLED." EARN PIXELS TO MAKE PROGRESS ON YOUR PROJECT.',
    box: say('MAPS, MONSTERS, AND RULES, ON EVERY PIECE OF PAPER YOU COULD FIND. IT ALL GOES IN THE GAME.'),
  }]);
  // Something is in that box. Until GOAT is out, it gives two little jumps now and then
  const restless = time => {
    const t = time % 3, up = !boxed() || t > 0.5 ? 0 : Math.round(Math.abs(Math.sin(t * Math.PI * 4)) * 3), a = PC_X + 1.25, b = PC_X + 1.875;
    return up ? [{ x0: PC_X + 1, y0: 2, x1: PC_X + 2, y1: 2.01, draw: g => box(g, a, 0.25, b, 0.5, 22, 35 + up, { top: mine.spine, x: mine.spine, y: (p, w, h) => { r(p, '#a8a498', 0, 0, w, h); mine.box(p, w, 13); } }) }] : [];
  };

  // The shelf: three rows of three, filled from the top as mementos are found
  const SHELF_Y = 4, frame = solid(0, SHELF_Y, 1, 2, 58, g => box(g, 0, SHELF_Y + 0.05, 0.6, SHELF_Y + 1.95, 0, 54, WOOD));
  const shelf = { ...frame, draw(g) {
    frame.draw(g);
    faceX(g, 0.6, SHELF_Y + 0.05, SHELF_Y + 1.95, 0, 54, (p, w, h) => {
      r(p, '#8a5a34', 0, 0, w, h);
      for (let j = 0; j < 3; j++) { r(p, '#3e2618', 2, 2 + j * 16, w - 4, 14); r(p, '#5a3a24', 2, 2 + j * 16, w - 4, 2); }
      Inventory.all().slice(0, 9).forEach((id, n) => Inventory.picture(p, id, 2 + n % 3 * 9, 7 + Math.floor(n / 3) * 16));
    });
  } };
  const lookAtShelf = place => { if (Inventory.any()) Inventory.open(true); else place.say('A SHELF FOR MEMENTOS. NOTHING ON IT BUT DUST. SOME GAMES HAVE THINGS TO KEEP.'); };

  const MAG = [4, 5], magazine = solid(...MAG, 1, 1, 6, g => Magazine.draw(g, ...MAG));      // on the rug
  Places.bedroom = Place(({ paper, child }) => {
    const desk = paper ? notebook : pc;
    return {
    w: BW, d: BD, pad: 1, back: '#17131c', still: true, indoors: true, ground: bedGround,
    solids: [bed, night, ...desk.solids, shelf, ...(child ? [magazine] : [])], moving: restless,
    things: [
      ...desk.things,
      ...[3, 4].map(x => ({ x, y: 0, dir: 3, top: 44, label: 'JOURNAL', act: () => Journal.open() })),
      ...[SHELF_Y, SHELF_Y + 1].map(y => ({ x: 0, y, dir: 2, label: 'SHELF', act: lookAtShelf })),
      ...[[1, 2], [2, 2], [2, 1], [1, 1]].map(([x, y]) => ({ x, y, label: 'SLEEP', top: 40, act: sleep })),
      ...(child ? [{ x: MAG[0], y: MAG[1], label: 'READ', top: 24, act: place => Magazine.open(() => { const own = AtHome[Save.me]; if (own && own.read) own.read(place); }) }] : []),
    ],
    exits: [{ x: BW, y: BED_Y, dir: 0, to: 'home', at: [0, BED_Y, 0], unless: () => boxed() && missing() }],
    };
  }, () => { const own = AtHome[Today.world.me]; return { paper: !!(own && own.paper && own.paper()), child: !Today.grown() }; });
  Furniture.living = { W, D, DOOR_X, ground: livingGround, solids: [tv, sofa, lamp, table] };      // for somebody else's (places/friend.js)
  Object.assign(Furniture, { sleep, shell, outside, calendarAt, openCalendar, bedIn, night, shelf, lookAtShelf, SHELF_Y, mine, missing });
})();
