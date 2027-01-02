'use strict';
// Start Crap: what you see and hear, and giving orders.
// The arrow is the joystick's. SELECT picks whoever is under it, along with their group, or lets go of everyone if nobody's there. Hold it, and
// the arrow drags a box. On someone who's already picked, it picks only them. Twice on someone picks everyone like them that they could see.
// SELECT on a building opens its menu in the panel. While it's open, the directions are the menu's, and GO closes it.
// In a campaign, only your own side can be picked. In the sandbox, anyone.
// SELECT and GO together pause it. Which campaigns have been played is saved with the player's story, as 'start-crap': { human: true, robot: true }
// GO sends whoever's picked there, sets them on an enemy, or puts them in a group with a friend. With nobody picked, hold it to look around.
Games['start-crap'].start = (crowd, keep, pay = then => then(), reward = () => { }) => {
  const W = 256, H = 224, PANEL = 34, VIEW = H - PANEL, EDGE = 44, { map, kinds } = StartCrap, { frames, stamp } = map;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const GREEN = '#48e060', RED = '#ff5040', GOLD = '#ffcf5a';
  // How each kind looks and sounds. middle, top: how high up those are. ring: around its feet. wide: how much wider it is than most, to point at. legs: pictures a second when running, and how many there are. men: how many of them there are to look like, if it's not only one
  // stand(t), attack(t, end), leap(t): which picture, that long into it. says: the tones for joining, fighting, and going somewhere, as [from, to, how long, how loud]. What they say when they're picked is in voices.js
  const looks = {
    quarterback: { middle: 11, top: 34, ring: 9, legs: [13, 8], stand: t => 'stand' + Math.floor(t * 1.4) % 2,
      attack: t => (t < 0.2 ? 'throw0' : t < 0.42 ? 'throw1' : t < 0.54 ? 'throw2' : t < 0.85 ? 'throw3' : 'stand0'),
      says: { join: [[200, 300, 0.16, 0.05]], fight: [[220, 330, 0.14, 0.05]], go: [[170, 200, 0.07, 0.04]] } },
    compy: { middle: 5, top: 17, ring: 7, legs: [15, 6], stand: t => 'stand' + (t % 5 < 2.4 ? 0 : t % 5 < 3.6 ? 1 : t % 5 < 4.1 ? 0 : 2), attack: t => 'scratch' + (t < 0.1 ? 0 : t < 0.26 ? 1 : 2),
      says: { join: [[1000, 1500, 0.16, 0.05]], fight: [[1300, 700, 0.14, 0.05]], go: [[1000, 1200, 0.07, 0.04]] } },
    velociraptor: { middle: 11, top: 32, ring: 12, legs: [17, 8], stand: t => 'stand' + (t % 6 < 2.6 ? 0 : t % 6 < 3.6 ? 1 : t % 6 < 4.4 ? 0 : 2), attack: t => (t < 0.13 ? 'bite0' : t < 0.3 ? 'bite1' : t < 0.48 ? 'bite2' : 'stand0'),
      leap: t => 'leap' + (t < 0.25 ? 0 : t < 0.3 ? 1 : t < 0.39 ? 2 : t < 0.5 ? 3 : t < 0.6 ? 4 : 5),
      says: { join: [[600, 980, 0.2, 0.05]], fight: [[1400, 480, 0.3, 0.06]], go: [[640, 820, 0.09, 0.04]] } },
    firefighter: { middle: 12, top: 35, ring: 10, legs: [12, 8], stand: t => 'stand' + Math.floor(t * 1.2) % 2, attack: t => (t < 0.25 ? 'hose0' : t < 1.75 ? 'hose' + (1 + Math.floor(t * 14) % 2) : t < 2 ? 'hose0' : 'stand0'),
      says: { join: [[440, 660, 0.18, 0.05]], fight: [[600, 1100, 0.2, 0.05], [1100, 600, 0.32, 0.04]], go: [[480, 560, 0.09, 0.04]] } },      // a little siren
    nurse: { middle: 11, top: 33, ring: 9, legs: [13, 8], stand: t => 'stand' + Math.floor(t * 1.3) % 2, attack: t => (t < 0.24 ? 'bag0' : t < 0.42 ? 'bag1' : t < 0.6 ? 'bag2' : 'stand0'), heal: t => (t < 0.55 ? 'dose0' : t < 1.05 ? 'dose1' : 'stand0'),
      says: { join: [[330, 440, 0.16, 0.04]], fight: [[440, 330, 0.12, 0.05], [220, 200, 0.2, 0.04]], go: [[330, 370, 0.08, 0.04]] } },
    exterminator: { middle: 12, top: 36, ring: 10, legs: [12, 8], stand: t => 'stand' + Math.floor(t * 1.2) % 2, attack: t => (t < 0.2 ? 'spray0' : t < 0.4 ? 'spray1' : 'spray0'), zap: t => (t < 0.12 ? 'stand0' : 'zap' + Math.floor(t * 18) % 2),
      says: { join: [[260, 360, 0.16, 0.05]], fight: [[1400, 1800, 0.08, 0.03], [300, 420, 0.14, 0.05]], go: [[250, 290, 0.08, 0.04]] } },
    rebel: { middle: 11, top: 33, ring: 9, men: 3, legs: [13, 8], stand: t => 'stand' + Math.floor(t * 1.3) % 2, attack: t => (t < 0.18 ? 'punch0' : t < 0.34 ? 'punch1' : t < 0.5 ? 'punch2' : 'stand0'),
      says: { join: [[240, 340, 0.16, 0.05]], fight: [[260, 380, 0.14, 0.05]], go: [[200, 240, 0.07, 0.04]] } },
    forklift: { middle: 13, top: 40, ring: 13, legs: [12, 4], stand: t => 'stand' + (t % 7 < 4 ? Math.floor(t * 3) % 2 : t % 7 < 5.2 ? 2 : t % 7 < 6.4 ? 3 : 0), attack: t => (t < 0.2 ? 'fork0' : t < 0.36 ? 'fork1' : t < 0.66 ? 'fork2' : t < 0.9 ? 'fork3' : 'stand0'),
      says: { join: [[90, 130, 0.25, 0.06]], fight: [[330, 330, 0.16, 0.05], [415, 415, 0.16, 0.04]], go: [[80, 115, 0.18, 0.06]] } },      // it beeps, rumbles, and honks
    brachiosaurus: { middle: 19, top: 66, ring: 21, wide: 10, legs: [7, 6], stand: t => 'stand' + (t % 8 < 3.6 ? 0 : t % 8 < 5 ? 1 : t % 8 < 6 ? 0 : 2),
      attack: (t, end) => (end === 'tail' ? (t < 0.38 ? 'tail0' : t < 0.52 ? 'tail1' : t < 1 ? 'tail2' : t < 1.4 ? 'tail3' : 'stand0') : t < 0.18 ? 'stand0' : t < 0.68 ? 'head0' : t < 1.35 ? 'head1' : t < 1.9 ? 'head2' : 'stand0'),
      says: { join: [[90, 150, 0.5, 0.08]], fight: [[150, 55, 0.6, 0.1]], go: [[75, 95, 0.3, 0.08]] } },
    mule: { middle: 17, top: 37, ring: 15, wide: 4, legs: [8, 8], stand: t => (t < 2 ? 'balance' + Math.floor(t * 10) % 6 : 'stand0'),      // it steps in place until it has its balance, and then it's still, so the screen can be too
      attack: t => (t < 0.3 ? 'laser0' : t < 0.7 ? 'laser1' : t < 1 ? 'laser2' : 'stand0'),
      says: { join: [[180, 300, 0.2, 0.05]], fight: [[130, 1300, 0.3, 0.05]], go: [[150, 150, 0.06, 0.05], [200, 200, 0.12, 0.04]] } },
    drone: { middle: 21, top: 44, ring: 12, legs: [16, 2], stand: t => 'stand' + (Math.floor(t * 16) % 2 + (Math.sin(t * 2.2) > 0 ? 2 : 0)),
      attack: t => (t < 1.4 ? 'drop' : 'stand') + (Math.floor(t * 16) % 2 + (t < 0.35 ? 0 : t < 0.95 ? 2 : t < 1.4 ? 4 : 0)),      // it drops one, bobs up, and folds the next box
      says: { join: [[300, 620, 0.2, 0.04]], fight: [[880, 440, 0.16, 0.05]], go: [[340, 420, 0.12, 0.04]] } },
    dilophosaurus: { middle: 10, top: 36, ring: 12, legs: [13, 8], stand: t => 'stand' + (t % 6 < 2.8 ? 0 : t % 6 < 4 ? 1 : t % 6 < 4.6 ? 0 : 2), attack: t => (t < 0.16 ? 'spit0' : t < 0.42 ? 'spit1' : t < 0.68 ? 'spit2' : t < 0.88 ? 'spit3' : 'stand0'),
      says: { join: [[400, 640, 0.18, 0.05]], fight: [[620, 260, 0.2, 0.05]], go: [[430, 520, 0.09, 0.04]] } },
  };
  const body = u => { const n = looks[u.kind].men ? u.id % looks[u.kind].men : 0; return u.kind + (n ? n + 1 : ''); };
  const SIDES = { human: '#5aa0ff', dinosaur: '#ff9a4a', robot: '#c88aff' };
  const ARC = { football: 26, venom: 14, package: 0 }, SPLAT = {        // how high each flies, and where it lands: a burst of colors, and how wide
    football: { colors: ['#8a7a5a', '#d8c8a0'], many: 7, wide: 50, sound() { Sound.tone(130, 60, 0.14, 0.09); } },
    venom: { colors: ['#a8e83c', '#d8ff80', '#5c9c28'], many: 10, wide: 34, sound() { Sound.tone(700, 160, 0.1, 0.05); Sound.hiss(0.18, 0.03); } },
    package: { colors: ['#b98a52', '#f4f1e4', '#8a6238', '#f4f1e4'], many: 13, wide: 58, sound() { Sound.tone(95, 38, 0.22, 0.13); Sound.hiss(0.1, 0.05); } },      // cardboard, and those white things that get everywhere
  };
  const say = (u, what) => { for (const tone of looks[u.kind].says[what]) Sound.tone(...tone); };
  // A drone at work, looking somebody over: what it says, for how long, and how it sounds
  const SCAN = [{ text: ['HALT! SCANNING FOR OBJECTS', 'FROM AFTER CUTOFF'], lasts: 3, voice: 'scan' }, { text: ['MOVE ALONG.'], lasts: 1.8, voice: 'along' }];      // together, as long as SCANNING in war.js. the first one's as long as STILL
  let scanning = [];                               // { who, step, t }
  let spotted = [];                                // drones that have just seen someone: { who, t }
  let war = StartCrap.war(), page = 'title', time = 0, since = 0, chosen = [], arrow = { x: W / 2, y: VIEW / 2 }, fast = 0, camera = { x: 256, y: 200 }, marks = [], bits = [], beams = [], chart = null, shake = 0, last = null, sent = null, grip = null;      // chosen: everyone who's picked, and the first one does the talking. last: who was picked, when, and where, to notice a second press. sent: the same, for GO. grip: SELECT's being held: { x, y (where on the map it was pressed), who (was there), since, finger (a finger's drawing the box, not SELECT) }
  let hush = () => {}, quiet = 0, spoke = false; StartCrap.voices.warm();      // hush: stops whoever's talking. quiet: when they'll be done. spoke: the last thing said was that something else
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), turn = to => { page = to; since = 0; };
  const look = (x, y) => { camera.x = clamp(x - W / 2, 0, map.W - W); camera.y = clamp(y - VIEW / 2, 0, map.H - VIEW); };
  // ---- the main menu: a campaign for each side, and the sandbox, where everyone takes orders ----
  // They're in the order of the story their title cards tell. ends: when the last picture of its attack is up. then it holds still. from: where its shot comes out, from its feet
  const SIDE = [{ kind: 'quarterback', name: 'HUMANS', ends: 0.84, from: [22, -50] }, { kind: 'mule', name: 'ROBOTS', ends: 0.99, from: [5, -59] }, { kind: 'dilophosaurus', name: 'DINOSAURS', ends: 0.87, from: [-40, -16] }], SANDBOX = 3;
  const cards = [...SIDE.map((s, i) => ({ x: 2 + i * 85, y: 30, w: 82, h: 146 })), { x: 2, y: 182, w: 252, h: 34 }];
  // What's told before each battle, a card at a time: [picture, from dev-assets/cards.js, and what it says]
  const STORY = {
    escape: [['card-created', 'HUMANS CREATED INTELLIGENT ROBOTS,', 'NOT REALIZING THEY\'D BE STARTIN\' CRAP.'], ['card-outlawed', 'THE ROBOTS OUTLAWED ANY', 'TECHNOLOGY BEYOND 1930,', 'AND TOOK IT ALL AWAY.']],
    base: [],                                      // straight on from the escape
    human: [],
    robot: [['card-dinosaurs', 'THEN THE ROBOTS BROUGHT BACK', 'THE DINOSAURS.'], ['card-loose', 'THE DINOSAURS DIDN\'T WANT', 'TO BE IN ZOOS.']],
    dinosaur: [['card-wild', 'THE DINOSAURS HELPED THE WILD', 'TAKE BACK THE CITIES.']],
  };
  const played = () => Save.read('start-crap') || {}, first = i => (i && i < SANDBOX ? SIDE[i - 1] : null), locked = i => !!first(i) && !played()[kinds[first(i).kind].side];      // each campaign waits for the one before it
  const LEVELS = { human: ['escape', 'base', 'human'], robot: ['robot'], dinosaur: ['dinosaur'] };      // the missions in each campaign, in order
  let level = null, later = false, said = [], saying = null, won = false;      // level: which mission. later: they got far enough to start again from there. said: which captions have been up. saying: the one that is: { text, t }. won: they got out
  let card = 0;                                    // how many cards they've seen of this story
  let mine = null;                                 // whose orders you give. null: everyone's
  let spot = 0, before = 0, show = null;           // spot: which one's lit up on the menu. before: the last campaign that was. show: the attack that's on, or over and holding still: { i, t }
  function menu(to = 0) { place('crossroads'); war = StartCrap.war(); chosen = []; marks = []; bits = []; beams = []; shake = 0; spot = to; before = 0; show = null; pause = null; hush(); quiet = 0; Sound.tone(200, 400, 0.12); turn('menu'); }
  let fresh = false;                               // was that the first time that campaign was played?
  function back() { const i = SIDE.findIndex(s => kinds[s.kind].side === mine); menu(!mine ? SANDBOX : fresh && i < SANDBOX - 1 ? i + 1 : i); fresh = false; }      // to the menu, on the one that's just been unlocked
  function after() {                               // a battle's over. on to the next one, or another go at this one, or the menu
    const m = mission(), next = level && LEVELS[mine][LEVELS[mine].indexOf(level) + 1];
    if (m && m.again && !won) newPlay(); else if (won && next) { level = next; later = false; card = -1; nextCard(); } else back();
  }
  const over = (x, y) => cards.findIndex(c => x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h);
  function light(i) { if (i === spot) return; spot = i; show = null; Sound.tone(420, 480, 0.05, 0.03); }
  function pick(i) {
    light(i); if (i === SANDBOX) { mine = null; level = null; hush(); quiet = 0; pay(newPlay); return; }
    if (locked(i)) { Sound.tone(130, 90, 0.12, 0.07); return; }
    if (show && !show.sent) { enter(); return; }     // again: never mind the show
    show = { i, t: 0, sent: false }; const clip = StartCrap.voices.next(SIDE[i].kind); hush(); speak(clip);
  }
  function enter() { if (show.sent) return; show.sent = true; const { side } = kinds[SIDE[show.i].kind]; pay(() => { mine = side; level = LEVELS[side][0]; later = false; card = 0; Sound.tone(160, 240, 0.4, 0.05); turn('card'); }); }
  function nextCard() { if (++card < STORY[level].length) { Sound.tone(160, 240, 0.4, 0.05); turn('card'); } else if (mission().scene) newScene(); else newPlay(); }
  function cardDraw(g) {
    const [picture, ...lines] = STORY[level][card]; r(g, '#0c0e10', 0, 0, W, H); stamp(g, picture, 0, 0); r(g, SIDES[mine], 0, 152, W, 1);
    const all = g.globalAlpha, dark = 1 - Math.min(1, since * 1.6); if (dark > 0) { r(g, 'rgba(0,0,0,' + dark + ')', 0, 0, W, H); }
    let left = Math.floor((since - 0.4) * 34); lines.forEach((s, i) => { if (left > 0) Font.draw(g, s.slice(0, left), (W - Font.width(s)) >> 1, 164 + i * 11 + (3 - lines.length) * 5, '#f4f1e4'); left -= s.length; });
    if (left > 8 && time % 1 < 0.7) Font.draw(g, Input.touch ? 'TAP TO GO ON' : 'PRESS SELECT', W / 2, 208, SIDES[mine], 1, 0.5);
    g.globalAlpha = all;
  }
  function menuUpdate(dt, pad) {
    if (show) {
      const { kind } = SIDE[show.i], { wind } = kinds[kind], was = show.t; show.t += dt;
      if (was < wind && show.t >= wind) { if (kind === 'mule') { Sound.tone(2200, 240, 0.26, 0.06); Sound.tone(1100, 90, 0.2, 0.05); } else if (kind === 'dilophosaurus') Sound.hiss(0.14, 0.05); else Sound.tone(300, 520, 0.12, 0.03); }
      if (show.t > SIDE[show.i].ends + 0.7) { enter(); if (page !== 'menu') return; }
    }
    if (pad.hit.left && spot > 0 && spot < SANDBOX) light(spot - 1); if (pad.hit.right && spot < SANDBOX - 1) light(spot + 1);
    if (pad.hit.down && spot < SANDBOX) { before = spot; light(SANDBOX); } else if (pad.hit.up && spot === SANDBOX) light(before);
    if (pad.hit.action && since > 0.2) pick(spot);
  }
  function menuDraw(g) {
    r(g, 'rgba(6,8,10,.62)', 0, 0, W, H); shout(g, 'CHOOSE A SIDE', 9, '#ffb040', 2);
    const frame = (c, color, on) => { r(g, on ? '#ffffff' : '#4a5044', c.x, c.y, c.w, c.h); r(g, '#0c0e10', c.x + 1, c.y + 1, c.w - 2, c.h - 2); if (on) { r(g, color, c.x + 1, c.y + 1, c.w - 2, c.h - 2); r(g, '#0c0e10', c.x + 3, c.y + 3, c.w - 6, c.h - 6); } };
    SIDE.forEach(({ kind, name, ends }, i) => {
      const c = cards[i], on = spot === i, color = SIDES[kinds[kind].side], x = c.x + (c.w >> 1), y = c.y + 106, look = looks[kind], shut = locked(i), pic = 'big-' + kind + '-' + (show && show.i === i ? look.attack(Math.min(show.t, ends)) : look.stand(shut ? 0 : (time + i * 1.7) % 7));
      frame(c, color, on); g.save(); g.beginPath(); g.rect(c.x + 3, c.y + 3, c.w - 6, c.h - 6); g.clip();
      const all = g.globalAlpha; g.globalAlpha = on ? 0.34 : 0.16; for (let j = 0; j < 8; j++) r(g, color, c.x, c.y + 128 - j * j * 3 - j * 2, c.w, 200); g.globalAlpha = all;      // its color, brighter toward the ground
      r(g, '#0c0e10', c.x, c.y + 127, c.w, 30); r(g, color, c.x, c.y + 127, c.w, 1);
      g.globalAlpha = 0.6; stamp(g, '~' + pic, x, y); g.globalAlpha = all; g.restore(); stamp(g, pic, x, y);
      if (shut) {                                   // a padlock, and what it's waiting for
        r(g, 'rgba(8,10,12,.78)', c.x + 3, c.y + 3, c.w - 6, c.h - 6); const y = c.y + 38;
        r(g, '#c8ccb8', x - 6, y, 12, 2); r(g, '#c8ccb8', x - 8, y + 2, 3, 10); r(g, '#c8ccb8', x + 5, y + 2, 3, 10); r(g, '#8a6a20', x - 11, y + 11, 22, 17); r(g, GOLD, x - 11, y + 11, 22, 15); r(g, '#3a2c10', x - 2, y + 15, 4, 4); r(g, '#3a2c10', x - 1, y + 18, 2, 5);
        ['PLAY THE', first(i).name, 'FIRST.'].forEach((s, j) => Font.draw(g, s, x, y + 38 + j * 10, on ? '#ffffff' : '#9aa08c', 1, 0.5));
      }
      Font.draw(g, name, x, c.y + 133, shut ? '#6a7064' : on ? '#ffffff' : color, 1, 0.5);
    });
    const c = cards[SANDBOX], on = spot === SANDBOX; frame(c, '#ffb040', on);
    Font.draw(g, 'SANDBOX', W / 2, c.y + 7, on ? '#ffffff' : '#ffb040', 1, 0.5); Font.draw(g, 'EVERYONE TAKES YOUR ORDERS.', W / 2, c.y + 19, '#c8ccb8', 1, 0.5);
    if (show) shot(g);
  }
  function shot(g) {                               // what it throws, spits, or shoots, on its way off the screen
    const { kind, from } = SIDE[show.i], t = show.t - kinds[kind].wind, c = cards[show.i], x = c.x + (c.w >> 1) + from[0], y = c.y + 106 + from[1]; if (t < 0) return;
    if (kind === 'mule') { if (t < 0.2) for (const [w, color] of [[t < 0.09 ? 7 : 4, 'rgba(255,58,88,.35)'], [t < 0.09 ? 4 : 2, '#ff3a58'], [t < 0.09 ? 2 : 0, '#ffffff']]) if (w) bolt(g, color, w, [x, y], [x + 120, y + 60]); return; }
    if (t < 1.2) stamp(g, 'big-' + kinds[kind].throws + '-' + Math.floor(t * 20) % 4, x + t * 230 * Math.sign(from[0]), y + t * 60 - Math.sin(Math.min(1, t * 1.4) * Math.PI) * 16);
  }
  function place(name) { scanning = []; spotted = []; smoke = []; tow = null; map.tidy(); if (map.name !== name) { map.use(name); chart = null; } }
  const mission = () => (level ? StartCrap.missions[level] : null);
  function newPlay() { site = null; menuOf = null; placing = null; told = null; const m = mission(), from = later ? m.later : m; place(m && m.map || 'crossroads'); if (m && m.gate) map.lock(true); war = m ? StartCrap.war(from.start, m.level) : StartCrap.war(); said = m && m.says && later ? m.says.slice(0, 2) : []; saying = null; won = false; opened = false; chosen = m && m.level && m.level.together ? war.units.filter(ours) : []; last = null; sent = null; grip = null; pause = null; going = null; marks = []; bits = []; beams = []; arrow = { x: W / 2, y: VIEW / 2 }; look(...(m ? from.look : [392, 280])); Sound.tone(200, 600, 0.2); turn('play'); }

  // ---- the scene before a level: some talking, and maybe a change of clothes ----
  // act: { step (which one it's on), t (how long), shown (how much of what they're saying), changed }
  const DARK = 0.7, HOLD = 0.35;                   // seconds to fade out, and to stay that way
  // In the middle of a level it's talk(steps), and everyone holds still for it. act has those steps, and who's saying them
  let act = null; const script = () => act.steps || mission().scene.steps, step = () => script()[act.step], saidAll = () => act.shown >= step().text.length;
  // A car getting carried off. 4 drones come down to it, hook on, lift it, and take it away over the rooftops. It's over once it's off the screen
  // tow: { thing (the car, while it's still on the map), x, y, z (how high), dx, hang: each drone's { u, x, y, z } }
  let tow = null; const COME = 1.9, HOOK = 0.7, LIFT = 1.3, AWAY = [0.87, -0.5];
  function towing({ carry, at: [x, y] }) {
    const thing = { id: carry, x: Math.round(x), y: Math.round(y) }, flip = /2$/.test(carry) ? -1 : 1; map.put(thing);
    tow = { thing, id: carry, x, y, z: 0, speed: 0, hooked: false, hang: [[-20, -10], [20, -10], [-20, 10], [20, 10]].map(([a, b], i) => ({ i, a: (a - b) * flip, b: (a + b) / 2, u: { id: i, kind: 'drone', act: 'run', empty: true, angle: 2.6, t: i * 0.37, hp: 1, path: [] }, x: 0, y: 0, z: 0 })) };
  }
  const ease = k => k * k * (3 - 2 * k);
  function towUpdate(dt) {                         // -> whether it's gone
    const t = act.t, k = ease(clamp(t / COME, 0, 1)), up = clamp((t - COME - HOOK) / LIFT, 0, 1), off = t > COME + HOOK + LIFT * 0.8;
    if (!tow.hooked && t > COME + HOOK * 0.5) { tow.hooked = true; for (let i = 0; i < 4; i++) setTimeout(() => Sound.tone(1300, 900, 0.04, 0.03), i * 70); }
    if (up && tow.thing) { map.take(tow.thing); tow.thing = null; Sound.tone(70, 130, 1.2, 0.07, 'sawtooth'); }
    tow.z = ease(up) * 30; if (off) { tow.speed = Math.min(95, tow.speed + dt * 70); tow.x += AWAY[0] * tow.speed * dt; tow.y += AWAY[1] * tow.speed * dt; }
    for (const h of tow.hang) { h.u.t += dt; h.u.angle = k < 1 ? 2.6 : Math.atan2(AWAY[1], AWAY[0]); h.x = tow.x + h.a + (1 - k) * (170 + h.i * 22); h.y = tow.y + h.b - (1 - k) * (60 - h.i * 16); h.z = tow.z + 15 + (1 - k) * 16 + (calm.matches ? 0 : Math.sin(h.u.t * 5) * 1.2); }
    return tow.x - camera.x > W + 60 || tow.y - tow.z - camera.y < -60;
  }
  function towShadows(g) { if (!tow) return; const s = tow.z * 0.5; if (!tow.thing) stamp(g, '~' + tow.id, tow.x + s, tow.y + s * 0.2); for (const h of tow.hang) stamp(g, '~' + picture(h.u), h.x + s, h.y + s * 0.2); }
  function towDraw(g) {
    if (!tow) return; if (!tow.thing) stamp(g, tow.id, tow.x, tow.y - tow.z);
    for (const h of [...tow.hang].sort((a, b) => a.y - b.y)) {
      if (tow.hooked) { const x0 = h.x, y0 = h.y - h.z - 17, x1 = tow.x + h.a * 0.4, y1 = tow.y + h.b * 0.4 - tow.z - 9, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) r(g, i % 3 ? '#2a2c30' : '#a8acb0', Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); }
      stamp(g, picture(h.u), h.x, h.y - h.z);
    }
  }
  const towed = () => { if (tow && tow.thing) map.take(tow.thing); tow = null; };      // it's gone, whether or not anybody waited to see it
  function newScene() {
    const m = mission(); place(m.map); war = StartCrap.war(m.scene.start, { ...m.level, together: null }); chosen = []; marks = []; bits = []; beams = []; spotted = []; saying = null; pause = null; grip = null;
    look(...m.look); act = { step: 0, t: 0, shown: 0, changed: false }; tow = null; if (step().carry) towing(step()); Sound.tone(200, 400, 0.2, 0.04); turn('scene');
  }
  function talk(steps, one) {                      // whoever's closest to what's on the screen says it, unless it's somebody in particular
    const cx = camera.x + W / 2, cy = camera.y + VIEW / 2, off = u => Math.hypot(u.x - cx, u.y - cy) - (u.kind === 'quarterback' ? 400 : 0), who = one || war.units.filter(u => ours(u) && war.up(u)).sort((a, b) => off(a) - off(b))[0]; if (!who) return;
    act = { step: 0, t: 0, shown: 0, steps, who, from: { ...camera } }; grip = null; going = null; placing = null; const x = who.x - camera.x, y = who.y - camera.y; if (x < 30 || x > W - 30 || y < 60 || y > VIEW - 10) look(who.x, who.y - 20); Sound.tone(200, 400, 0.2, 0.04); turn('scene');
  }
  function nextStep() {
    const steps = script(); act.step++; act.t = 0; act.shown = 0; if (act.step >= steps.length && act.steps) { camera = act.from; act = null; turn('play'); return; } if (act.step >= steps.length) { chosen = war.units.filter(ours); act = null; turn('play'); return; }
    if (step().go) war.go(war.units.filter(ours), ...step().go);
  }
  function hurry() { if (!step().text) return; if (!saidAll()) act.shown = step().text.length; else { Sound.tone(420, 480, 0.05, 0.03); nextStep(); } }      // SELECT: all of it at once, then on to the next
  function sceneUpdate(dt, pad) {
    if (!act.steps) war.update(dt); act.t += dt; const now = step();
    if (now.text) {
      const was = Math.floor(act.shown); if (act.step || since > 0.5) act.shown = Math.min(now.text.length, act.shown + dt * 32);
      if (Math.floor(act.shown) > was && Math.floor(act.shown) % 3 === 0 && now.text[Math.floor(act.shown) - 1] !== ' ') { const low = [150, 118, 185][(now.who || 0) % 3]; Sound.tone(low + Math.random() * 30, low, 0.04, 0.03); }
      if ((pad.hit.action || pad.hit.fire) && since > 0.4) hurry();
    } else if (now.carry) { if (towUpdate(dt) || (pad.hit.action || pad.hit.fire) && since > 0.4) { towed(); nextStep(); } }
    else if (now.go) { if (act.t > 1.1 && war.units.every(u => !ours(u) || !u.path.length) || act.t > 2.5) nextStep(); }
    else if (!act.changed && act.t >= DARK + HOLD / 2) { const a = act; newPlay(); chosen = []; page = 'scene'; act = a; act.changed = true; }
    else if (act.t >= DARK * 2 + HOLD) nextStep();
  }
  const dark = () => (!act || !step().change ? 0 : clamp(Math.min(act.t / DARK, (DARK * 2 + HOLD - act.t) / DARK), 0, 1));
  function sceneDraw(g) {
    const now = step(); r(g, '#0c0e10', 0, VIEW, W, PANEL); r(g, '#6a6e60', 0, VIEW, W, 1); r(g, '#33382f', 0, VIEW + 1, W, 2);
    if (now.text) {
      const u = act.who || war.units[now.who], x = Math.round(u.x - camera.x), y = Math.round(u.y - camera.y - looks[u.kind].top - 13 + (calm.matches ? 0 : Math.sin(time * 5)));
      r(g, '#0c1008', x - 10, y, 21, 9); r(g, '#0c1008', x - 9, y - 1, 19, 11); r(g, '#f4f1e4', x - 9, y, 19, 9); r(g, '#0c1008', x - 3, y + 9, 7, 3); r(g, '#0c1008', x - 1, y + 12, 3, 1); r(g, '#f4f1e4', x - 2, y + 9, 5, 1); r(g, '#f4f1e4', x - 1, y + 10, 3, 1); r(g, '#f4f1e4', x, y + 11, 1, 1);
      for (let i = 0; i < 3; i++) if (saidAll() || Math.floor(time * 6) % 4 > i) r(g, '#33382f', x - 5 + i * 4, y + 4, 2, 2);      // who's talking
      face(g, body(u), 1); let left = Math.floor(act.shown); Font.wrap(now.text, W - 48).forEach((s, i) => { if (left > 0) Font.draw(g, s.slice(0, left), 40, VIEW + 6 + i * 7, '#f4f1e4'); left -= s.length + 1; });
      if (saidAll() && time % 1 < 0.7) Font.draw(g, Input.touch ? 'TAP TO GO ON' : 'PRESS SELECT', W - 6, VIEW + 28, SIDES[mine], 1, 1);
    }
    const k = dark(); if (k > 0) r(g, 'rgba(0,0,0,' + k + ')', 0, 0, W, H);
  }

  // What a level has going on besides the fighting: captions, the gate, and whether they've made it
  const seen = kind => { const all = war.units.filter(u => u.kind === kind && war.up(u)); return all.filter(u => u.x > camera.x + 8 && u.x < camera.x + W - 8 && u.y > camera.y + 24 && u.y < camera.y + VIEW - 2).length > all.length / 2; };      // are most of them on the screen?
  function follow(dt) {                            // a caption stays for at least 3 seconds before the next one
    const m = mission(); if (!m) return;
    if (saying && (saying.t += dt) > 6.5) saying = null;
    for (const it of m.says || []) if (!said.includes(it) && (it.talk || !saying || saying.t > 3) && it.when(war, seen)) { said.push(it); if (it.talk) { talk(it.talk, it.who && it.who(war)); return; } if (it.text) { saying = { text: it.text, t: 0 }; Sound.tone(520, 660, 0.08, 0.03); } break; }
    if (m.later && !later && m.later.when(war)) later = true;
    if (m.guards && !open() && !war.units.some(u => u.kind === m.guards && war.up(u))) { map.lock(false); opened = true; Sound.tone(900, 120, 0.5, 0.06); }
    if (m.won && m.won(war)) won = true;
  }
  let opened = false; const open = () => opened;

  // ---- paused, by pressing both buttons at once ----
  // going: GO, just pressed: { x, y, t }. It waits a moment before it's an order, in case SELECT is on its way too
  let pause = null, going = null;                  // pause: { spot }, which row is lit up
  const ROWS = ['GO ON', 'EXIT'], rowAt = (x, y) => (x >= 78 && x < 178 && y >= 88 && y < 88 + ROWS.length * 18 ? Math.floor((y - 88) / 18) : -1);
  function choice(i) { pause = null; Sound.tone(420, 480, 0.05, 0.03); if (i === 1) menu(mine ? SIDE.findIndex(s => kinds[s.kind].side === mine) : SANDBOX); }
  function pauseUpdate(pad) {
    const to = clamp(pause.spot + (pad.hit.down ? 1 : 0) - (pad.hit.up ? 1 : 0), 0, ROWS.length - 1); if (to !== pause.spot) { pause.spot = to; Sound.tone(420, 480, 0.05, 0.03); }
    if (pad.hit.action) choice(pause.spot);
  }
  function pauseDraw(g) {
    r(g, 'rgba(6,8,10,.6)', 0, 0, W, H); r(g, '#4a5044', 70, 58, 116, 74); r(g, '#0c0e10', 71, 59, 114, 72); shout(g, 'PAUSED', 67, '#ffb040', 2);
    ROWS.forEach((s, i) => { const y = 88 + i * 18, on = pause.spot === i; if (on) r(g, '#33503a', 78, y, 100, 16); Font.draw(g, s, W / 2, y + 6, on ? '#ffffff' : '#9aa08c', 1, 0.5); });
  }

  // ---- buildings ----
  // site: the one that's picked. menuOf: the menu that's open in the panel: { rows: [{ text, cost, go() }], spot, since }. placing: what's about to be put up. told: why something can't be done, or how it's going: { text, t }
  let smoke = [];                                  // wrecked cars
  let site = null, menuOf = null, placing = null, told = null;
  const { BUILDS, TRAINS } = StartCrap, base = () => war.base, tell = text => { told = { text, t: 0 }; }, no = why => { tell(why); Sound.tone(170, 130, 0.12, 0.05); };
  // The building at that spot on the screen: its ground, or anything up to how high it is
  function siteAt(x, y) { if (!base()) return null; const X = x + camera.x, Y = y + camera.y; return [...base().buildings].sort((a, b) => b.y - a.y).find(b => { const f = map.foot(b.thing); for (let z = 0; z <= (b.done ? BUILDS[b.kind].high : 6); z += 4) if (map.inside(f, X, Y + z)) return true; return false; }) || null; }
  // The car there, if it's any use: quarterbacks can get in, or only forklifts are picked, and they could move it
  const movers = () => chosen.length > 0 && chosen.every(u => u.kind === 'forklift');
  const lifts = c => (c.parts ? chosen.some(u => u.kind === 'forklift') : movers());      // could they move it? with the crate, one forklift among them is enough
  const carAt = (x, y) => (war.seats || movers()) && war.cars.find(c => { if (c.by) return false; const f = map.foot(c.thing, 2); for (let z = 0; z <= 16; z += 2) if (map.inside(f, x + camera.x, y + camera.y + z)) return true; return false; }) || null;
  const hurt = c => !!base() && !c.parts && c.hp < war.whole;      // a forklift fixes it, instead of lifting it
  const putUp = kind => ({ text: BUILDS[kind].name, cost: BUILDS[kind].cost, tech: BUILDS[kind].tech, go() { placing = kind; menuOf = null; site = null; arrow.y = Math.min(arrow.y, VIEW - 20); } });
  const closed = () => { menuOf = null; site = null; };
  function openMenu(rows) { menuOf = rows.length ? { rows, spot: 0, since: 0 } : null; }
  function pickSite(b) {
    chosen = []; last = null; site = b; told = null; Sound.tone(260, 390, 0.1, 0.05); const { makes = [], learns = [] } = BUILDS[b.kind];
    if (!b.done) openMenu([{ text: 'KEEP BUILDING', go: closed }, { text: 'CALL IT OFF', go() { base().cancel(b); closed(); Sound.tone(300, 120, 0.25, 0.06); } }]);
    else if (b === base().home && !base().open) openMenu([]);
    else openMenu([...makes.map(kind => ({ text: kinds[kind].name, cost: TRAINS[kind].cost, tech: TRAINS[kind].tech, rebel: TRAINS[kind].rebel, go() { const why = base().train(b, kind); if (why) no(why); else Sound.tone(330, 440, 0.1, 0.05); } })), ...learns.filter(kind => !war.learned[kind] && !base().learning(kind)).map(kind => ({ text: TRAINS[kind].name, cost: TRAINS[kind].cost, go() { const why = base().train(b, kind); if (why) no(why); else pickSite(b); } })), ...(b === base().home ? [putUp('tent'), putUp('stadium'), putUp('emergency'), ...(base().parts ? [putUp('tomorrow')] : [])] : [])]);
  }
  // Rebels go right into a tent. Anyone else would stop being what they are, so it asks, and it starts on no
  function ask(b) {
    const who = chosen.filter(u => u.kind !== 'rebel' && u.kind !== 'forklift'); if (!who.length || base().space(b) < 1) return; site = b; told = null; Sound.tone(260, 390, 0.1, 0.05);
    openMenu([{ text: 'STAY OUTSIDE', go() { closed(); Sound.tone(300, 200, 0.06, 0.03); } }, { text: who.length > 1 ? 'BE REBELS AGAIN' : 'BE A REBEL AGAIN', go() { closed(); if (base().enter(who, b, true)) { marks.push({ x: b.x, y: b.y - 12, t: 0, color: GREEN }); say(who[0], 'join'); } } }]);
  }
  function menuKeys(pad) {                         // up and down pick a row. left and right walk away from it
    menuOf.since++; const to = clamp(menuOf.spot + (pad.hit.down ? 1 : 0) - (pad.hit.up ? 1 : 0), 0, menuOf.rows.length - 1); if (to !== menuOf.spot) { menuOf.spot = to; Sound.tone(420, 480, 0.05, 0.03); }
    if (pad.hit.fire && menuOf.since > 12 || pad.hit.left || pad.hit.right) { closed(); Sound.tone(300, 200, 0.06, 0.03); } else if (pad.hit.action && menuOf.since > 12) menuOf.rows[menuOf.spot].go();
  }
  const rowTall = () => (menuOf.rows.length > 4 ? 6 : menuOf.rows.length > 3 ? 7 : 10), priced = () => menuOf.rows.some(it => it.tech), roomy = () => priced() || menuOf.rows.some(it => it.text.length > 16), menuLeft = () => (roomy() ? 74 : 100); // 5 rows only just fit. priced: something in it takes tech, so there's a column for that. roomy: that, or a long name
  const menuRow = (x, y) => (menuOf && x >= menuLeft() && x < 169 && y >= VIEW + 4 && y < VIEW + 4 + menuOf.rows.length * rowTall() ? Math.floor((y - VIEW - 4) / rowTall()) : -1);
  function putDown() { const why = base().build(placing, arrow.x + camera.x, arrow.y + camera.y); if (why) { no(why); return; } placing = null; Sound.tone(120, 70, 0.2, 0.1); Sound.hiss(0.15, 0.04); }

  // Whoever is at that spot on the screen, or close enough
  function at(x, y) {
    let best = null, least = 15;
    for (const u of war.units) if (war.up(u)) { const d = Math.hypot(u.x - camera.x - x, u.y - looks[u.kind].middle - camera.y - y) - (looks[u.kind].wide || 0); if (d < least) { least = d; best = u; } }
    return best;
  }
  const ours = u => !u.hides && (!mine || kinds[u.kind].side === mine);
  // One voice at a time. While someone's talking, nobody else answers, and their line waits for next time
  const talking = () => time < quiet;
  function speak(clip) { if (!clip || !clip.samples) return; hush = Sound.play(clip.samples, clip.rate, 0.45) || (() => {}); quiet = time + clip.samples.length / clip.rate; }
  // Pick someone who's already picked, and they might have something else to say. After that it starts over
  function select(all, u = all[0]) {
    if (!u) { chosen = []; return; }
    const { next, again } = StartCrap.voices, already = chosen.includes(u); chosen = [u, ...all.filter(o => o !== u)]; if (talking()) return;
    const extra = already && !spoke && again(u.kind); spoke = !!extra; speak(extra || next(u.kind));
  }
  // Pressed again, quickly and in the same place? It counts for the same one, even if they've moved, or someone's in front of them
  const again = (x, y) => last && time - last.time < 0.45 && Math.hypot(x - last.x, y - last.y) < 10 && war.up(last.who) ? last.who : null;
  function choose(x, y, u = at(x, y)) {
    const c = (!u || ours(u)) && !again(x, y) && carAt(x, y), crew = c ? war.riders(c) : []; if (crew.length) { closed(); last = { who: crew[0], time, x, y }; select(crew); return; }      // picking a car picks whoever's in it
    if (c && !u && war.seats) { closed(); select([]); tell(c.parts ? 'PARTS. A FORKLIFT CAN CARRY THEM.' : c.wrecked ? 'WRECKED. A FORKLIFT CAN FIX IT.' : hurt(c) ? 'IT\'S DAMAGED. A FORKLIFT CAN FIX IT.' : 'AN EMPTY CAR. ROOM FOR ' + war.seats + ' QUARTERBACKS.'); return; }
    const b = !u && !again(x, y) && siteAt(x, y); closed(); if (b) { pickSite(b); return; }
    const twice = again(x, y); u = twice || u; last = twice || !u ? null : { who: u, time, x, y };
    if (!u) select([]);
    else if (!ours(u)) last = null;                 // not yours to pick
    else if (twice) { select(war.units.filter(o => o.kind === u.kind && !o.car && ours(o) && war.up(o) && Math.hypot(o.x - u.x, o.y - u.y) <= war.SIGHT), u); for (const who of chosen) marks.push({ who, t: 0, color: GREEN }); }
    else select(chosen.includes(u) ? [u] : war.group(u), u);
  }
  // Everyone in the box. Only one side takes orders at a time, so it's whichever has the most in there
  const box = () => { const a = arrow.x + camera.x, b = arrow.y + camera.y; return [Math.min(a, grip.x), Math.min(b, grip.y), Math.max(a, grip.x), Math.max(b, grip.y)]; };
  const afoot = all => (all.some(u => !u.car) ? all.filter(u => !u.car) : all);      // whoever's in a car stays there, unless they're all there is
  const boxed = () => { if (!grip) return false; const [a, b, c, d] = box(), size = Math.max(c - a, d - b); return size > 40 || size > 5 && grip.since > 0.18; };      // or was it only a press, on the move?
  function within([a, b, c, d]) {
    const sides = {}; for (const u of war.units) { const x = u.x, y = u.y - looks[u.kind].middle; if (war.up(u) && ours(u) && x > a - 4 && x < c + 4 && y > b - 4 && y < d + 4) (sides[kinds[u.kind].side] = sides[kinds[u.kind].side] || []).push(u); }
    return Object.values(sides).sort((p, q) => q.length - p.length)[0] || [];
  }
  function setDown(u) { if (war.early(u)) { Sound.tone(170, 130, 0.08, 0.04); return; } const why = war.lower(u); if (why) no(why); else { sent = null; say(u, 'go'); } }      // GO on a forklift that's carrying a car
  function send(x, y) {
    if (!chosen.length) return;
    let who = at(x, y); if (chosen.length === 1 && who === chosen[0] && who.cargo) { setDown(who); return; }
    if (chosen.includes(who)) who = null;
    const first = chosen[0]; let c = (!who || war.friends(who, first)) && carAt(x, y); if (c && c.parts && !lifts(c)) c = null;
    if (c && chosen.every(u => u.car === c)) return;     // already in it
    const forks = chosen.filter(u => u.kind === 'forklift'), fix = c && hurt(c) && forks.length > 0;
    if (c && !c.parts && chosen.some(u => u.kind === 'quarterback') && !(fix && c.wrecked)) { if (war.board(chosen, c)) { if (fix) base().repair(forks, c); sent = null; marks.push({ x: c.x, y: c.y, t: 0, color: GREEN }); say(first, 'join'); } else no(c.wrecked ? 'NOBODY\'S GETTING IN THAT ONE.' : 'THAT CAR\'S FULL.'); return; }
    if (c && (fix || lifts(c)) && !war.early(chosen)) { const why = fix ? base().repair(chosen, c) : war.lift(chosen, c); if (why) no(why); else { sent = null; marks.push({ x: c.x, y: c.y, t: 0, color: GREEN }); say(first, 'go'); } return; }
    const b = !who && siteAt(x, y); if (who && who.hides) who = null;                 // whoever's hiding has to be walked up to
    if (b) { const into = base().enter(chosen, b); if (b.kind === 'tent' && b.done) ask(b); if (into) { sent = null; marks.push({ x: b.x, y: b.y - 12, t: 0, color: GREEN }); say(first, 'join'); return; } if (b.kind === 'tent' && !menuOf && chosen.some(u => u.kind !== 'forklift')) tell(b.done ? 'THAT TENT\'S FULL.' : 'THE TENT ISN\'T UP YET.'); }
    if (!(who && !war.friends(who, first)) && war.early(chosen)) { Sound.tone(170, 130, 0.08, 0.04); return; }      // a drone just told them to halt
    if (who && war.friends(who, first)) { war.join(chosen, who); chosen = [first, ...war.group(first).filter(u => u !== first)]; marks.push({ who, t: 0, color: GREEN }); say(first, 'join'); }      // they're all picked now, so the next order is for the whole group
    else if (who) { war.attack(chosen, who); marks.push({ who, t: 0, color: RED }); say(first, 'fight'); }
    else {                                           // GO twice in the same place sets a trap there, for whoever has them
      const px = x + camera.x, py = y + camera.y, twice = sent && sent.who === chosen && time - sent.time < 0.45 && Math.hypot(px - sent.x, py - sent.y) < 12 && chosen.some(u => kinds[u.kind].traps);
      if (twice) war.trap(chosen, sent.x, sent.y); else war.go(chosen, px, py);
      sent = twice ? null : { who: chosen, time, x: px, y: py }; marks.push({ x: px, y: py, t: 0, color: twice ? GOLD : GREEN }); 
      // One of them answers, going through all the lines they have between them. If none of them have anything to say, it's a tone
      if (twice) say(first, 'fight'); else if (!talking()) { const clip = StartCrap.voices.move(chosen.map(u => u.kind)); if (clip) speak(clip); else say(first, 'go'); }
    }
  }

  // GO. Twice quickly in the same place also brings the view there, whoever's picked. gone: the last one, on the screen and on the map. jumped: it moved the view,
  // so the mouse is over somewhere else now, and any more quick clicks aren't meant for there. moused: the mouse moved the arrow last
  let gone = null, moused = false;
  function order(x, y) {
    const X = x + camera.x, Y = y + camera.y, quick = gone && time - gone.time < 0.45;
    if (quick && gone.jumped && Math.hypot(x - gone.x, y - gone.y) < 10) { gone.time = time; return; }
    const twice = quick && Math.hypot(X - gone.X, Y - gone.Y) < 12; gone = { x, y, X, Y, time, jumped: twice }; send(x, y);
    if (twice) { look(X, Y); if (!moused) arrow = { x: clamp(X - camera.x, 0, W - 1), y: clamp(Y - camera.y, 0, VIEW - 1) }; }
  }
  // SELECT, pressed and let go, picks whoever was under the arrow when it was pressed. If the arrow went somewhere in between, it's everyone in the box
  function hold(dt, pad) {
    if (pad.hit.action) grip = { x: arrow.x + camera.x, y: arrow.y + camera.y, who: at(arrow.x, arrow.y), since: 0 };
    if (!grip) return;
    if (pad.action || grip.finger) { grip.since += dt; return; }
    letGo();
  }
  function letGo() {
    if (boxed()) { closed(); select(afoot(within(box()))); last = null; } else choose(grip.x - camera.x, grip.y - camera.y, grip.who && war.up(grip.who) ? grip.who : null);
    grip = null;
  }
  // The mouse, or a finger, can move the view too. onChart: it went down on the little map, and hasn't let go. pull: where it was last, with GO's button held and nobody picked
  // finger: one that just came down on the map. It's a tap once it lets go, unless it moved, which draws a box. If a second one joins it, they're moving the view: { x, y }
  let onChart = false, pull = null, finger = null;
  function poke() {                                // it let go
    const it = finger, g = grip; finger = null; if (page !== 'play' || pause) return;
    if (it) touch(it.x, it.y); else if (g && g.finger) { if (boxed()) letGo(); else { grip = null; touch(g.x - camera.x, g.y - camera.y); } }
  }
  function trace(x, y) {                           // it moved
    const to = { x: clamp(x, 0, W - 1), y: clamp(y, 0, VIEW - 1) };
    if (finger && placing) finger = arrow = to;      // the building goes along, until it lets go
    else if (finger && Math.hypot(x - finger.x, y - finger.y) > 5) { if (menuOf) closed(); grip = { x: finger.x + camera.x, y: finger.y + camera.y, who: null, since: 0, finger: true }; finger = null; }
    if (grip && grip.finger) arrow = to;
  }
  const glide = (x, y) => { onChart = true; look((x - W + 48) / 48 * map.W, (y - VIEW - 3) / 31 * map.H); };
  function touch(x, y) {                           // a finger: first who, then where. someone who's picked: only them, and then nobody
    if (menuOf) closed(); arrow = { x, y }; moused = false; if (placing) { putDown(); return; }
    const u = at(x, y), b = !u && siteAt(x, y), c = carAt(x, y); if (b && !chosen.some(u => u.kind === 'rebel' || u.kind !== 'forklift' && b.kind === 'tent' || u.cargo && u.cargo.parts && b === base().home) || c && (chosen.some(u => u.car === c) || !lifts(c) && (c.parts || !chosen.some(u => u.kind === 'quarterback')))) { choose(x, y); return; }
    if (!chosen.length || again(x, y)) choose(x, y); else if (chosen.length === 1 && u === chosen[0]) { if (u.cargo) setDown(u); else chosen = []; } else if (chosen.includes(u)) choose(x, y); else order(x, y);
  }
  function pan(dt, pad) {                            // the directions move the view
    if (!pad.x && !pad.y) { fast = 0; return; }
    fast = Math.min(1, fast + dt * 2.5); const go = (150 + 210 * fast) * dt / (pad.x && pad.y ? 1.35 : 1);
    camera.x = clamp(camera.x + pad.x * go, 0, map.W - W); camera.y = clamp(camera.y + pad.y * go, 0, map.H - VIEW);
  }
  function steer(dt, pad) {
    if (pad.fire && !chosen.length && !grip) { pan(dt, pad); return; }
    if (!pad.x && !pad.y) { fast = 0; return; }
    moused = false; fast = Math.min(1, fast + dt * 2.2);
    const go = (70 + 170 * fast) * dt / (pad.x && pad.y ? 1.35 : 1); let x = arrow.x + pad.x * go, y = arrow.y + pad.y * go;
    // Near the edge, the map moves instead
    const push = (n, way, size, cam, whole) => { const over = way > 0 ? n - (size - EDGE) : way < 0 ? n - EDGE : 0; if (over * way <= 0) return [n, cam]; const to = clamp(cam + over, 0, whole - size); return [n - (to - cam), to]; };
    [x, camera.x] = push(x, pad.x, W, camera.x, map.W); [y, camera.y] = push(y, pad.y, VIEW, camera.y, map.H);
    arrow.x = clamp(x, 2, W - 3); arrow.y = clamp(y, 2, VIEW - 3);
  }
  const near = u => u.x > camera.x - 20 && u.x < camera.x + W + 20 && u.y > camera.y - 10 && u.y < camera.y + VIEW + 50;
  let hushed = () => {};                           // stops whichever drone is talking
  function remark({ who, step }) { if (!near(who)) return; if (!step) Sound.tone(700, 1100, 0.12, 0.03); const { samples, rate } = StartCrap.voices.remark(SCAN[step].voice); hushed(); hushed = Sound.play(samples, rate, 0.4) || (() => {}); }
  function scans(dt) {                             // on to the next line, unless somebody's hit it
    for (const s of scanning) { s.t += dt; if (s.who.target || !war.up(s.who)) { s.step = SCAN.length; hushed(); } else if (s.t > SCAN[s.step].lasts) { s.step++; s.t = 0; if (s.step < SCAN.length) remark(s); } }
    scanning = scanning.filter(s => s.step < SCAN.length);
  }
  function hear(news) {
    for (const it of news) {
      const { what, unit, by } = it;
      if (what === 'spot') { spotted.push({ who: unit, t: 0 }); Sound.tone(500, 1500, 0.1, 0.07); Sound.tone(1500, 1500, 0.22, 0.05); continue; }
      if (what === 'scan') { scanning.push({ who: unit, step: 0, t: 0 }); remark(scanning[scanning.length - 1]); continue; }
      if (what === 'open' || what === 'found' || what === 'parts' || what === 'built' || what === 'trained' || what === 'learned' || what === 'fall back' || what === 'moved in' || what === 'called' || what === 'signed' || what === 'load' || what === 'unload' || what === 'got in' || what === 'wreck' || what === 'fix' || what === 'broke' || what === 'lift' || what === 'set down' || what === 'raid' || what === 'beaten') { baseNews(it); continue; }
      const { x, y } = unit;
      const thrown = kinds[(by || unit).kind].throws;
      if (what === 'slam') {
        const { x, y } = it; shake = 0.25; Sound.tone(70, 28, 0.35, 0.16); Sound.hiss(0.12, 0.05);
        for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; bits.push({ x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 5, dx: Math.cos(a) * 75, dy: Math.sin(a) * 45 - 12, t: 0, c: ['#8a8478', '#b8b0a0', '#5a564e'][i % 3] }); }
      }
      if (what === 'spray') Sound.hiss(0.26, 0.045);
      if (what === 'laser') {
        const a = by.angle, to = [x, y - looks[unit.kind].middle]; beams.push({ from: [by.x + Math.cos(a) * 6, by.y + Math.sin(a) * 3.6 - 25], to, t: 0 });
        Sound.tone(2200, 240, 0.26, 0.06); Sound.tone(1100, 90, 0.2, 0.05);
        for (let i = 0; i < 9; i++) bits.push({ x: to[0], y: to[1], dx: Math.cos(i * 0.7) * 38, dy: Math.sin(i * 0.7) * 26 - 16, t: 0, c: ['#ff3a58', '#ffd0d8', '#ff8a5a'][i % 3] });
      }
      if (what === 'trap') { for (let i = 0; i < 3; i++) Sound.tone(420 + i * 130, 380 + i * 130, 0.04 + i * 0.05, 0.03); Sound.tone(120, 80, 0.12, 0.06); }
      if (what === 'snap') { Sound.tone(1700, 420, 0.12, 0.09); Sound.tone(260, 60, 0.3, 0.12, 'sawtooth'); Sound.hiss(0.08, 0.1); shake = 0.15; for (let i = 0; i < 10; i++) bits.push({ x, y: y - 4, dx: Math.cos(i * 0.63) * 48, dy: Math.sin(i * 0.63) * 22 - 26, t: 0, c: ['#ffffff', '#d0ccc4', '#8a7a5a'][i % 3] }); }
      if (what === 'zap') { Sound.tone(70, 1900, 0.35, 0.07, 'sawtooth'); Sound.tone(110, 90, 0.5, 0.06, 'sawtooth'); Sound.hiss(0.4, 0.05); }
      if (what === 'heal') { Sound.tone(780, 1040, 0.12, 0.03); Sound.tone(1560, 2080, 0.2, 0.015, 'sine'); for (let i = 0; i < 4; i++) bits.push({ x: x + (i - 1.5) * 5, y: y - 12 - (i % 2) * 6, plus: true, t: -i * 0.06 }); }
      if (what === 'leap') Sound.tone(700, 1500, 0.22, 0.05);
      if (what === 'throw') { if (thrown === 'venom') Sound.hiss(0.14, 0.05); else if (thrown === 'package') Sound.tone(900, 240, 0.28, 0.03); else Sound.tone(300, 520, 0.12, 0.03); }
      if (what === 'hit' && unit.act === 'stun' && !unit.held) for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.4; bits.push({ x, y: y - 12, dx: Math.cos(a) * 75, dy: Math.sin(a) * 45 - 20, t: 0, c: i % 2 ? '#ffffff' : '#8cc8ff' }); }      // it's shut off, so that hurt twice as much
      if (what === 'hit') { const { colors, many, wide, sound } = SPLAT[thrown]; sound(); for (let i = 0; i < many; i++) { const a = i / many * Math.PI * 2; bits.push({ x, y: y - 9, dx: Math.cos(a) * wide, dy: Math.sin(a) * wide * 0.6 - 20, t: 0, c: colors[i % colors.length] }); } }
      if (what === 'scratch' && by.kind === 'forklift') { Sound.tone(210, 90, 0.12, 0.08); Sound.tone(1500, 1100, 0.06, 0.03); for (let i = 0; i < 8; i++) bits.push({ x, y: y - 8, dx: Math.cos(i * 0.8) * 42, dy: Math.sin(i * 0.8) * 18 - 42, t: 0, c: ['#ffe890', '#ffffff', '#a89878'][i % 3] }); }
      else if (what === 'scratch' && by.kind === 'velociraptor') { Sound.tone(it.claws ? 520 : 760, 150, it.claws ? 0.16 : 0.07, 0.06); for (let i = it.claws ? -1 : 0; i < (it.claws ? 2 : 1); i++) bits.push({ x: x + i * 6, y: y - 12 + i * 3, claw: true, t: 0 }); }
      else if (what === 'scratch' && by.kind === 'exterminator') { Sound.hiss(0.16, 0.05); for (let i = 0; i < 9; i++) bits.push({ x: x + (i % 3 - 1) * 4, y: y - 14, dx: Math.cos(by.angle + (i - 4) * 0.16) * 30, dy: Math.sin(by.angle + (i - 4) * 0.16) * 18 - 20, t: 0, c: ['#d8e4a0', '#f0f4d0', '#a8b870'][i % 3] }); }
      else if (what === 'scratch' && by.kind === 'nurse') { Sound.tone(170, 80, 0.12, 0.08); Sound.tone(1900, 1500, 0.05, 0.02); for (let i = 0; i < 6; i++) bits.push({ x, y: y - 8, dx: Math.cos(i * 1.05) * 34, dy: Math.sin(i * 1.05) * 16 - 34, t: 0, c: ['#f0eee8', '#c8ccd4', '#e0b040'][i % 3] }); }      // whatever was in the bag
      else if (what === 'scratch' && by.kind === 'rebel') { Sound.tone(190, 70, 0.1, 0.08); for (let i = 0; i < 5; i++) bits.push({ x, y: y - 11, dx: Math.cos(i * 1.26) * 36, dy: Math.sin(i * 1.26) * 18 - 24, t: 0, c: i % 2 ? '#ffe890' : '#ffffff' }); }      // pow
      else if (what === 'scratch') { Sound.tone(900, 400, 0.05, 0.04); bits.push({ x: x + (Math.random() - 0.5) * 8, y: y - 10 + (Math.random() - 0.5) * 6, claw: true, t: 0 }); }
      if (what === 'out') { crowd.victory(0.35); Sound.tone(420, 90, 0.4, 0.06); if (chosen.includes(unit)) chosen = chosen.filter(u => u !== unit); }
    }
  }

  function baseNews({ what, unit, x, y, car, was, tech }) {
    const dust = (x, y, many, wide, colors) => { for (let i = 0; i < many; i++) { const a = i / many * Math.PI * 2; bits.push({ x: x + Math.cos(a) * wide * 0.5, y: y + Math.sin(a) * wide * 0.25, dx: Math.cos(a) * wide, dy: Math.sin(a) * wide * 0.5 - 24, t: 0, c: colors[i % colors.length] }); } };
    if (what === 'open') [330, 440, 550].forEach((n, i) => Sound.tone(n, n, 0.1 + i * 0.12, 0.05));
    if (what === 'found') { Sound.tone(330, 495, 0.16, 0.05); Sound.tone(660, 660, 0.3, 0.03); for (const who of war.group(unit)) marks.push({ who, t: 0, color: GREEN }); }
    if (what === 'parts') { Sound.tone(100, 45, 0.2, 0.12); [440, 660, 880, 1320].forEach((n, i) => Sound.tone(n, n * 1.02, 0.1 + i * 0.1, 0.05)); dust(x, y - 24, 24, 60, ['#ffd040', '#fff0a8', '#b07c44']); }
    if (what === 'built') { Sound.tone(220, 440, 0.3, 0.08); Sound.tone(660, 880, 0.4, 0.04); dust(x, y - 20, 24, 70, ['#c8a878', '#f4ecd8', '#8a6a44']); if (site && site.done && menuOf && site.x === x && site.y === y) pickSite(site); }
    if (what === 'trained') { const clip = StartCrap.voices.next(unit.kind); marks.push({ who: unit, t: 0, color: GREEN }); if (clip && near(unit) && !talking()) speak(clip); else Sound.tone(440, 660, 0.14, 0.05); }
    if (what === 'learned') [523, 659, 784, 1047].forEach((n, i) => Sound.tone(n, n, 0.1 + i * 0.1, 0.05));
    if (what === 'moved in') { Sound.tone(520, 700, 0.09, 0.04); chosen = chosen.filter(u => u.id !== unit.id); if (was !== 'rebel') tell('A REBEL AGAIN.' + (tech ? ' WE GOT ' + tech + ' TECH BACK.' : '')); }
    if (what === 'raid') { for (let i = 0; i < 3; i++) setTimeout(() => Sound.tone(520, 300, 0.34, 0.08, 'sawtooth'), i * 420); tell(war.raid.fronts().length > 1 ? 'THEY\'RE COMING FROM TWO SIDES!' : 'THE ROBOTS ARE COMING!'); }
    if (what === 'beaten') [392, 494, 587, 784].forEach((n, i) => Sound.tone(n, n, 0.1 + i * 0.1, 0.05));
    if (what === 'wreck') { map.skin(car.thing, 'old-wreck-' + car.thing.id.slice(-1)); smoke.push(car); shake = 0.3; Sound.tone(90, 30, 0.5, 0.16); Sound.hiss(0.5, 0.1); dust(x, y - 6, 26, 95, ['#ff8a3a', '#ffe890', '#3a3632', '#8a8478']); }
    if (what === 'fix' && was) { const { thing } = car; map.skin(thing, thing.first.replace(/[12]$/, thing.id.slice(-1))); smoke = smoke.filter(c => c !== car); }      // it's a car again
    if (what === 'broke') no('NOT ENOUGH VINTAGE LEFT.');
    if (!unit || !near(unit)) return;
    if (what === 'fix') { [0, 0.11, 0.22].forEach(t => setTimeout(() => Sound.tone(1250, 900, 0.05, 0.05), t * 1000)); dust(x, y - 8, 12, 45, ['#ffe890', '#ffffff', '#b07c44']); }
    if (what === 'fall back') { marks.push({ who: unit, t: 0, color: GOLD }); Sound.tone(500, 330, 0.12, 0.04); }
    if (what === 'called') Sound.tone(330, 440, 0.1, 0.04);
    if (what === 'signed') { Sound.tone(440, 660, 0.1, 0.05); Sound.hiss(0.08, 0.03); }
    if (what === 'got in') { Sound.tone(140, 90, 0.07, 0.08); Sound.tone(420, 300, 0.04, 0.03); }
    if (what === 'lift') { Sound.tone(70, 190, 0.45, 0.07, 'sawtooth'); Sound.tone(900, 700, 0.05, 0.03); }
    if (what === 'set down') { Sound.tone(100, 45, 0.2, 0.12); Sound.hiss(0.08, 0.05); dust(x, y, 12, 40, ['#a8a498', '#8a8678', '#c8c4b4']); }
    if (what === 'load') Sound.tone(190, 260, 0.1, 0.04); if (what === 'unload') { Sound.tone(150, 80, 0.12, 0.06); dust(unit.x + Math.cos(unit.angle) * 12, unit.y + Math.sin(unit.angle) * 7, 6, 30, ['#b07c44', '#e0b070']); }
  }

  // ---- drawing ----
  const oval = (g, c, x, y, rx, ry) => { g.fillStyle = c; for (let i = 0, n = Math.ceil(rx * 5); i < n; i++) { const a = i / n * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1); } };
  function picture(u) {
    const way = ((Math.round(u.angle / (Math.PI * 2) * 16) % 16) + 16) % 16, { t } = u, { legs, stand, attack, heal, zap, leap } = looks[u.kind], name = what => body(u) + '-' + what + '-' + way;
    if (u.empty && (u.act === 'run' || u.act === 'stand' && !u.target)) return name('drop' + (2 + Math.floor(t * 16) % 2));      // no box yet
    if (u.act === 'run') return name('run' + Math.floor(t * legs[0]) % legs[1]);
    if (u.act === 'back') return name(kinds[u.kind].flies ? stand(t) : 'run' + (legs[1] - 1 - Math.floor(t * legs[0] * 0.45) % legs[1]));      // the same steps, slower and in reverse
    if (u.act === 'fall') return name('fall' + (t < 0.14 ? 0 : 1));
    if (u.act === 'leap') return name(leap(t));
    if (u.act === 'heal') return name(heal(t));
    if (u.act === 'zap') return name(zap(t));
    if (u.act === 'set') return name('set0');
    if (u.act === 'stun') return name(kinds[u.kind].side === 'robot' && !(kinds[u.kind].flies && map.wall(u.x, u.y)) ? 'off0' : 'stand0');
    return name(u.act === 'attack' ? attack(t, u.end) : stand(t));
  }
  const lying = u => u.act === 'fall' ? clamp(4.5 - u.t, 0, 1) : 1;         // they lie there a bit, and then they've gone home
  function people(g) {
    const list = war.units.filter(lying);
    return [...riding(), ...list.filter(u => !u.car).map(u => ({ y: kinds[u.kind].flies && (war.up(u) && u.act !== 'stun' || map.wall(u.x, u.y)) ? 1e6 + u.y : u.y, draw(g) { const all = g.globalAlpha; g.globalAlpha = all * lying(u); const held = u.cargo ? cargo : u.load ? crate : null; if (held && Math.sin(u.angle) < -0.1) held(g, u); stamp(g, picture(u), u.x + (u.flash || u.held && u.t % 0.9 < 0.3 && u.t * 20 % 2 < 1 ? 1 : 0), u.y); if (held && Math.sin(u.angle) >= -0.1) held(g, u); g.globalAlpha = all; if (u.act === 'fall') for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.1; if (lying(u) === 1) r(g, GOLD, u.x + Math.cos(a) * 8, u.y - 12 + Math.sin(a) * 3, 2, 2); } } })),
      ...gate(), ...war.traps.filter(it => it.shut).map(it => ({ y: it.y + 4, draw(g) { stamp(g, 'trap-shut' + (it.t < 0.12 ? 0 : 1), it.x, it.y + 3); } })),
      ...war.balls.map(b => { const thrown = kinds[b.from.kind].throws, k = Math.min(1, b.t / b.lasts), x = b.x + (b.to.x - b.x) * k, y = b.y + (b.to.y - b.y) * k, z = b.z + ((thrown === 'package' ? 6 : 9) - b.z) * k + Math.sin(k * Math.PI) * b.lasts * (ARC[thrown]), way = (Math.round(Math.atan2((b.to.y - b.y) / 0.6, b.to.x - b.x) / (Math.PI * 2) * 16) + 16) % 16; return { y: y + 2, draw(g) { r(g, 'rgba(0,0,0,.4)', x - 2 + z * 0.4, y + z * 0.1, 4, 2); stamp(g, thrown + '-' + Math.floor(time * 24) % 4 + '-' + way, x, y - z * 0.8); } }; })];
  }
  // Whoever's in a car is sticking up out of the roof, behind it from the chest down
  const riding = () => war.cars.flatMap(c => war.riders(c).sort((a, b) => a.y - b.y).map(u => ({ y: c.y + 13 + u.seat * 0.01, draw(g) { g.save(); g.beginPath(); g.rect(u.x - 40, u.y - 64, 80, 49); g.clip(); stamp(g, picture(u), u.x, u.y - 3); g.restore(); } })));
  function carLife(g) {                            // how the cars are holding up, and how many are in each
    for (const c of war.cars) {
      const crew = war.riders(c); if (c.wrecked || c.by || !crew.length && c.hp === war.whole) continue; const k = c.hp / war.whole, y = c.y - 48, x = c.x - 14; r(g, '#000000', x, y, 28, 4); r(g, '#3a2020', x + 1, y + 1, 26, 2); r(g, c.flash ? '#ffffff' : k > 0.6 ? GREEN : k > 0.3 ? GOLD : RED, x + 1, y + 1, Math.max(1, Math.round(26 * k)), 2);
      for (let i = 0; i < war.seats; i++) { r(g, '#0c1008', x + 5 + i * 5, y - 5, 4, 4); r(g, i < crew.length ? SIDES.human : '#4a5044', x + 6 + i * 5, y - 4, 2, 2); }
    }
    for (const c of smoke) for (let i = 0; i < 7; i++) { const t = calm.matches ? i / 7 : (time * 0.45 + i / 7) % 1, s = 2 + t * 4; g.globalAlpha = (1 - t) * 0.5; r(g, i % 2 ? '#2a2826' : '#4a4642', c.x - s / 2 + Math.sin(i * 2.3 + t * 3) * (3 + t * 5), c.y - 9 - t * 34, s, s); g.globalAlpha = 1; }
  }
  const cargo = (g, { cargo: c }) => stamp(g, c.thing.id, c.x, c.y - c.up * 7);
  const crate = (g, u) => { const way = Math.round(u.angle / (Math.PI * 2) * 16) / 16 * Math.PI * 2; stamp(g, 'vintage', u.x + Math.cos(way) * 17, u.y + Math.sin(way) * 9 - 2); };      // what it's carrying, on its forks
  function edge(g, b, color) { const f = map.foot(b.thing, 2); f.forEach((p, i) => bolt(g, color, 1, p, f[(i + 1) % f.length])); }
  function plan(g) {                               // the grid, where it would go
    const { squares, ok } = base().fits(placing, arrow.x + camera.x, arrow.y + camera.y), all = g.globalAlpha;
    for (const s of squares) { g.globalAlpha = 0.34; g.fillStyle = s.ok ? GREEN : RED; g.beginPath(); s.corners.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); g.globalAlpha = 0.9; s.corners.forEach((p, i) => bolt(g, s.ok ? GREEN : RED, 1, p, s.corners[(i + 1) % 4])); }
    g.globalAlpha = ok ? 0.6 : 0.25; const { x, y } = base().fits(placing, arrow.x + camera.x, arrow.y + camera.y); stamp(g, placing, x, y); g.globalAlpha = all;
  }
  function works(g) {                              // how far along everything is
    for (const b of base().buildings) {
      const { cost, high } = BUILDS[b.kind], [x, mid] = base().middle(b), y = mid - (b.done ? high : 6) - 10, job = b.jobs[0]; if (b.done && !job) continue;
      const k = b.done ? Math.max(0, ...b.jobs.map(job => job.t / TRAINS[job.kind].lasts)) : b.got / cost; r(g, '#000000', x - 16, y, 32, 5); r(g, '#3a3420', x - 15, y + 1, 30, 3); r(g, GOLD, x - 15, y + 1, Math.round(30 * Math.min(1, k)), 3);
    }
  }
  function world(g) {
    const cx = Math.round(camera.x), cy = Math.min(map.H - VIEW, Math.round(camera.y) + (shake > 0 && !calm.matches ? Math.floor(time * 30) % 2 * 2 : 0)), list = people(g);
    map.draw(g, cx, cy, W, page === 'title' || page === 'menu' ? H : VIEW, list, g => {
      towShadows(g);
      if (page !== 'title' && page !== 'menu') lights(g);
      for (const m of marks) { const x = m.who ? m.who.x : m.x, y = m.who ? m.who.y : m.y, k = m.who ? 11 + Math.sin(m.t * 25) * 2 : 9 * (1 - m.t / 0.6) + 2; oval(g, m.color, x, y, k, k * 0.5); }
      const under = page === 'play' && (boxed() || placing || menuOf ? null : at(arrow.x, arrow.y)), more = boxed() ? afoot(within(box())) : under && !chosen.includes(under) && ours(under) && (!chosen.length || !war.friends(under, chosen[0])) ? war.group(under) : [];
      if (base() && page === 'play') { if (site) edge(g, site, GREEN); else if (!under && !boxed() && !placing) { const b = siteAt(arrow.x, arrow.y); if (b) edge(g, b, '#2a8a3c'); } }
      for (const u of more) if (!chosen.includes(u) && !u.car) { const k = looks[u.kind].ring - 1; oval(g, '#2a8a3c', u.x, u.y, k, k * 0.52); }      // whoever SELECT would pick
      if (page === 'play') { const c = !boxed() && !placing && !menuOf && carAt(arrow.x, arrow.y); for (const it of war.cars) { const on = chosen.some(u => u.car === it); if (on || it === c && (!it.wrecked || movers()) && (!under || under.car)) { const f = map.foot(it.thing, 2); f.forEach((p, i) => bolt(g, on ? GREEN : '#2a8a3c', 1, p, f[(i + 1) % 4])); } } }
      for (const u of chosen) if (!u.car) { const k = looks[u.kind].ring; oval(g, '#0c3014', u.x, u.y + 1, k, k * 0.55); oval(g, GREEN, u.x, u.y, k, k * 0.55); }
      for (const it of war.traps) if (!it.shut) { stamp(g, '~trap-open', it.x, it.y); stamp(g, 'trap-open', it.x, it.y); }
      for (const u of war.units) if (lying(u) === 1 && !u.car) { stamp(g, '~' + picture(u), u.x, u.y); if (u.cargo) stamp(g, '~' + u.cargo.thing.id, u.cargo.x, u.cargo.y); }
    });
    g.save(); g.translate(-cx, -cy);
    g.globalAlpha = 0.28; for (const it of list) if (it.draw) it.draw(g); g.globalAlpha = 1;           // a hint of whoever is behind something
    towDraw(g);
    for (const u of war.units) if (kinds[u.kind].spray && u.act === 'attack') water(g, u);
    for (const w of war.waves) ring(g, w);
    for (const u of war.units) if (u.act === 'stun' && !u.held) sparks(g, u);
    for (const { from, to, t } of beams) {
      const d = Math.ceil(Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]))) || 1, wide = t < 0.09 ? 3 : t < 0.15 ? 2 : 1;
      for (const [w, c] of [[wide + 2, 'rgba(255,58,88,.35)'], [wide, '#ff3a58'], [t < 0.09 ? 1 : 0, '#ffffff']]) if (w) for (let i = 0; i <= d; i++) r(g, c, Math.round(from[0] + (to[0] - from[0]) * i / d) - (w >> 1), Math.round(from[1] + (to[1] - from[1]) * i / d) - (w >> 1), w, w);
    }
    for (const b of bits) { if (b.plus) { if (b.t > 0) { const y = b.y - b.t * 26; r(g, GREEN, b.x - 1, y, 3, 1); r(g, GREEN, b.x, y - 1, 1, 3); } } else if (b.claw) for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) r(g, b.t < 0.08 ? '#ffffff' : '#ffb0a0', b.x - 4 + i * 3 + j, b.y - 3 + j, 1, 1); else r(g, b.c, b.x + b.dx * b.t, b.y + b.dy * b.t + 110 * b.t * b.t, b.t < 0.2 ? 2 : 1, b.t < 0.2 ? 2 : 1); }
    carLife(g);
    for (const u of war.units) if (war.up(u) && !u.car && (chosen.includes(u) || u.hp < kinds[u.kind].hp)) life(g, u, u.x - 9, u.y - looks[u.kind].top, 18, 3);
    if (page !== 'scene') for (const u of war.units) if (u.team && !u.car && ours(u) && war.up(u)) { const all = war.group(u); if (all[0] === u && all.length > 1) count(g, all); }
    if (base()) works(g); if (placing && page === 'play' && !pause) plan(g);
    for (const { who, t } of spotted) { const x = Math.round(who.x), y = Math.round(who.y - looks[who.kind].top - 12 - Math.sin(Math.min(1, t * 5) * Math.PI) * 5); r(g, '#0c1008', x - 3, y - 1, 6, 13); r(g, RED, x - 2, y, 4, 7); r(g, RED, x - 2, y + 8, 4, 3); }
    for (const { who, step } of scanning) if (near(who)) {
      const { text } = SCAN[step], w = Math.max(...text.map(s => Font.width(s))) + 9, h = text.length * 8 + 5, tip = Math.round(clamp(who.x, cx + 12, cx + W - 12)), x = clamp(tip - (w >> 1), cx + 3, cx + W - w - 3), y = Math.round(clamp(who.y - looks[who.kind].top - h - 5, cy + (saying ? 30 : 3), cy + VIEW - h - 6));
      r(g, '#0c1008', x - 1, y, w + 2, h); r(g, '#0c1008', x, y - 1, w, h + 2); r(g, '#0c1008', tip - 3, y + h, 7, 3); r(g, '#0c1008', tip - 1, y + h + 3, 3, 1); r(g, '#f4f1e4', x, y, w, h); r(g, '#f4f1e4', tip - 2, y + h, 5, 1); r(g, '#f4f1e4', tip - 1, y + h + 1, 3, 1); r(g, '#f4f1e4', tip, y + h + 2, 1, 1);
      text.forEach((s, i) => Font.draw(g, s, x + (w >> 1), y + 4 + i * 8, '#33284a', 1, 0.5));
    }
    if (boxed()) { const [a, b, c, d] = box().map(Math.round); for (const [n, k] of [['#0c3014', 1], [GREEN, 0]]) { r(g, n, a, b + k, c - a, 1); r(g, n, a, d + k, c - a + 1, 1); r(g, n, a + k, b, 1, d - b); r(g, n, c + k, b, 1, d - b); } }
    g.restore();
  }
  // What the drones at work can see. All of it at once, so it isn't brighter where they overlap
  function lights(g) {
    const all = war.units.map(war.light).filter(it => it && it.x > camera.x - 50 && it.x < camera.x + W + 50 && it.y > camera.y - 30 && it.y < camera.y + VIEW + 30); if (!all.length) return;
    g.fillStyle = 'rgba(255,232,120,.34)';
    const from = Math.floor(camera.y) - 1; for (let y = from; y < from + VIEW + 3; y++) {
      const spans = []; for (const it of all) { const k = 1 - ((y - it.y) / it.tall) ** 2; if (k > 0) spans.push([Math.round(it.x - it.wide * Math.sqrt(k)), Math.round(it.x + it.wide * Math.sqrt(k))]); }
      spans.sort((a, b) => a[0] - b[0]); let end = -1e9; for (const [a, b] of spans) { const x = Math.max(a, end); if (b > x) { g.fillRect(x, y, b - x, 1); end = b; } }
    }
  }
  // Beams across the bridge, for as long as somebody's guarding it
  function gate() {
    const m = mission(); if (!m || !m.gate || open() || page === 'menu' || page === 'title') return [];
    const [[a, b], [c, d]] = m.gate; return [{ y: Math.max(b, d) - 1, draw(g) { for (const z of [5, 10, 15]) { bolt(g, 'rgba(255,58,88,.35)', 3, [a, b - z], [c, d - z]); bolt(g, calm.matches || Math.floor(time * 20 + z) % 9 ? '#ff3a58' : '#ffffff', 1, [a, b - z], [c, d - z]); } } }];
  }
  // Drops fly out in rows, a bit up and then down. Each has its own spot in the fan
  function water(g, u) {
    const { wind, reach, spray: { wide, last } } = kinds[u.kind], x0 = u.x + Math.cos(u.angle) * 15, y0 = u.y + Math.sin(u.angle) * 9 - 14, arc = reach / 14, many = reach * 1.9;      // further takes a higher arc, and more of it
    for (let i = 0; i < many; i++) {
      const born = wind + (i * 0.618 % 1) * 0.3 + Math.floor((u.t - wind - (i * 0.618 % 1) * 0.3) / 0.3) * 0.3, k = (u.t - born) / 0.3; if (born < wind || born > last || k < 0) continue;
      const a = u.angle + (((i * 0.7549 + born * 1.7) % 1) * 2 - 1) * wide, d = reach + 4 - 15, x = x0 + Math.cos(a) * d * k, y = y0 + Math.sin(a) * d * k * 0.6 + 12 * k * k - Math.sin(k * Math.PI) * arc, big = k > 0.55 ? 2 : 1;
      r(g, i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? '#bfe6ff' : '#6ab8f0', Math.round(x), Math.round(y), big + (i % 3 === 0 ? 1 : 0), big);
      if (k > 0.86 && i % 3 === 0) r(g, '#e8f8ff', Math.round(x) - 1, Math.round(y) - 2, 1, 1);
    }
  }
  // Electricity, spreading out. It jumps around, but only inward, so the edge is as far as it gets
  const jump = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5; return v - Math.floor(v); };
  function bolt(g, c, wide, [x0, y0], [x1, y1]) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) r(g, c, x0 + (x1 - x0) * i / n - (wide >> 1), y0 + (y1 - y0) * i / n - (wide >> 1), wide, wide); }
  function ring(g, w) {
    const N = 56, now = calm.matches ? 0 : Math.floor(time * 24), all = g.globalAlpha, over = Math.max(0, w.t - kinds[w.by.kind].zap.grow) / 0.2; g.globalAlpha = 1 - over;
    const at = (i, k) => { const a = i / N * Math.PI * 2, d = Math.max(0, w.r - jump(i % N, now + k * 7) * 9 * (k + 1)); return [w.x + Math.cos(a) * d, w.y + Math.sin(a) * d]; };
    for (let i = 0; i < N; i++) bolt(g, 'rgba(70,140,255,.16)', 5, at(i, 0), at(i + 1, 0));
    for (let i = 0; i < N; i++) { bolt(g, '#6ab4ff', 2, at(i, 0), at(i + 1, 0)); if (jump(i, now) > 0.45) bolt(g, '#ffffff', 1, at(i, 0), at(i + 1, 0)); if (jump(i, now + 3) > 0.72) bolt(g, '#a8d8ff', 1, at(i, 0), at(i + 2, 2)); }
    g.globalAlpha = all;
  }
  function sparks(g, u) {
    const now = calm.matches ? 0 : Math.floor(time * 14), mid = looks[u.kind].middle - (kinds[u.kind].flies ? 11 : 0);
    for (let i = 0; i < 3; i++) if (jump(i, now) > 0.35) { const x = u.x + (jump(i, now + 1) - 0.5) * 24, y = u.y - mid + (jump(i, now + 2) - 0.5) * 18, m = [x + (jump(i, now + 3) - 0.5) * 9, y + 4]; bolt(g, '#8cc8ff', 1, [x, y], m); bolt(g, '#ffffff', 1, m, [x + (jump(i, now + 4) - 0.5) * 9, y + 8]); }
  }
  function count(g, all) {                         // how many are in a group, above the middle of it
    const mean = f => Math.round(all.reduce((n, u) => n + f(u), 0) / all.length), n = '' + all.length, x = mean(u => u.x), y = mean(u => u.y - looks[u.kind].top) - 12;
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) Font.draw(g, n, x + i, y + j, '#0c1008', 2, 0.5);
    Font.draw(g, n, x, y, '#ffffff', 2, 0.5);
  }
  function life(g, u, x, y, w, h) { const k = u.hp / kinds[u.kind].hp; r(g, '#000000', x, y, w, h); r(g, '#3a2020', x + 1, y + 1, w - 2, h - 2); r(g, k > 0.6 ? GREEN : k > 0.3 ? GOLD : RED, x + 1, y + 1, Math.max(1, Math.round((w - 2) * k)), h - 2); }
  function face(g, who, x) { const f = frames['face-' + who]; g.save(); g.beginPath(); g.rect(x, VIEW + 3, 31, 31); g.clip(); stamp(g, 'face-' + who, x + f[5], VIEW + 3 + f[6]); g.restore(); r(g, '#33382f', x + 32, VIEW + 3, 2, 31); }
  function panel(g) {
    r(g, '#0c0e10', 0, VIEW, W, PANEL); r(g, '#6a6e60', 0, VIEW, W, 1); r(g, '#33382f', 0, VIEW + 1, W, 2);
    const x = W - 48, y = VIEW + 3, kx = 48 / map.W, ky = 31 / map.H; if (!chart) chart = map.small(48, 31);
    g.drawImage(chart, x, y); r(g, '#33382f', x - 2, y, 2, 31);
    for (const u of war.units) if (war.up(u) && u.x > 0 && u.y > 0 && u.x < map.W && u.y < map.H) r(g, u.hides ? (time % 1 < 0.5 ? GOLD : '#8a6a20') : chosen.includes(u) ? '#ffffff' : SIDES[kinds[u.kind].side], x + u.x * kx - 1, y + u.y * ky - 1, 2, 2);
    if (base()) { for (const b of base().buildings) r(g, b.done ? '#f4ecd8' : GOLD, x + b.x * kx - 2, y + b.y * ky - 3, 4, 3); stores(g); }
    const a = x + Math.round(camera.x * kx), b = y + Math.round(camera.y * ky), w = Math.round(W * kx), h = Math.round(VIEW * ky); r(g, '#f4f1e4', a, b, w, 1); r(g, '#f4f1e4', a, b + h - 1, w, 1); r(g, '#f4f1e4', a, b, 1, h); r(g, '#f4f1e4', a + w - 1, b, 1, h);
    if (page === 'over') return;
    if (told && told.t < 2.4) { Font.draw(g, told.text, 8, VIEW + 14, GOLD); return; }
    if (placing) { [BUILDS[placing].name + ', ' + BUILDS[placing].cost + ' VINTAGE.', Input.touch ? 'TAP WHERE IT SHOULD GO.' : 'SELECT PUTS IT THERE.', Input.touch ? 'TAP HERE TO CANCEL.' : 'GO CANCELS.'].forEach((s, i) => Font.draw(g, s, 8, VIEW + 6 + i * 9, i ? '#c8ccb8' : '#ffffff')); return; }
    if (site) { sitePanel(g); return; }
    if (!chosen.length && base() && mission().goal && time % 12 < 6) { ['WHAT WE NEED:', ...mission().goal(war)].forEach((s, i) => Font.draw(g, s, 8, VIEW + 6 + i * 9, i ? '#ffffff' : GOLD)); return; }
    if (!chosen.length) { [Input.touch ? 'TAP SOMEONE TO PICK THEM.' : 'SELECT PICKS SOMEONE.', Input.touch ? 'DRAG TO DRAW A BOX.' : 'HOLD SELECT TO DRAG A BOX.', Input.touch ? 'DRAG 2 FINGERS TO LOOK AROUND.' : 'HOLD GO TO LOOK AROUND.', Input.touch ? 'BOTH BUTTONS FOR THE MENU.' : 'BOTH AT ONCE FOR THE MENU.'].forEach((s, i) => Font.draw(g, s, 8, VIEW + 5 + i * 7, '#c8ccb8')); return; }
    const some = [...new Set(chosen.map(u => u.kind))];
    if (chosen.length > 1) {                         // a face for each kind, how many of them, and how they're all doing
      some.forEach((kind, i) => {
        const all = chosen.filter(u => u.kind === kind), n = '' + all.length, x = 1 + i * 34; face(g, body(all[0]), x);
        if (all.length > 1) { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) Font.draw(g, n, x + 29 + i, VIEW + 5 + j, '#0c1008', 1, 1); Font.draw(g, n, x + 29, VIEW + 5, '#ffffff', 1, 1); }
        life(g, { kind, hp: all.reduce((n, u) => n + u.hp, 0) / all.length }, x + 1, VIEW + 29, 29, 4);
      });
      if (some.length < 3 && (mission() || {}).again && !base()) (Input.touch ? ['TAP TO SEND THEM THERE.', 'TAP AN ENEMY TO ATTACK.', 'TAP ONE FOR ONLY THEM.'] : ['GO SENDS THEM THERE.', 'GO ON AN ENEMY ATTACKS.', 'SELECT PICKS ONLY ONE.', 'BOTH AT ONCE FOR THE MENU.']).forEach((s, i) => Font.draw(g, s, 5 + some.length * 34, VIEW + 5 + i * 7, '#c8ccb8'));      // it's their first time
      return;
    }
    const [one] = chosen, k = kinds[one.kind]; face(g, body(one), 1);
    Font.draw(g, k.name, 40, VIEW + 7, '#ffffff'); Font.draw(g, one.hp + '/' + k.hp, 40, VIEW + 15, GREEN); life(g, one, 70, VIEW + 16, 40, 4);
    Font.draw(g, one.held ? 'STUCK IN A TRAP' : one.cargo ? (one.lower ? 'SETTING IT DOWN' : (Input.touch ? 'TAP IT TO SET THE ' : 'GO ON IT SETS THE ') + (one.cargo.parts ? 'CRATE DOWN' : 'CAR DOWN')) : one.lift ? (one.lift.c.parts ? 'GETTING THE CRATE' : 'GETTING A CAR') : one.fix ? 'FIXING A CAR' : one.haul || one.load ? 'HAULING VINTAGE' : one.into ? 'MOVING IN' : one.call ? 'GOING TO THE ' + BUILDS[one.call.to.kind].name : one.car ? (one.target ? 'FIGHTING FROM A CAR' : 'IN A CAR') : one.boards ? 'GETTING IN A CAR' : one.act === 'stun' ? 'SHUT OFF' : one.plan || one.act === 'set' ? 'SETTING A TRAP' : one.tired ? 'FALLING BACK' : one.target ? 'FIGHTING' : one.ward ? 'HELPING' : one.path.length ? 'ON THE WAY' : k.traps ? (Input.touch ? 'TAP TWICE TO SET A TRAP' : 'GO TWICE SETS A TRAP') : 'WAITING FOR ORDERS', 40, VIEW + 24, '#8a9080');
  }
  // How long until the next robots, and then how many of them are left
  function alarm(g) {
    const { raid } = war; if (!raid || raid.done) return; const here = raid.foes.length, left = Math.ceil(raid.left), sorts = new Set(raid.fronts().flatMap(({ units }) => units.map(([kind]) => kind))), name = sorts.size > 1 ? 'ROBOT' : sorts.has('mule') ? 'MULE' : 'DRONE', n = raid.foes.filter(war.up).length;
    const text = here ? n + ' ' + name + (n > 1 ? 'S' : '') + ' LEFT' : 'WAVE ' + (raid.n + 1) + ' IN ' + Math.floor(left / 60) + ':' + ('' + left % 60).padStart(2, '0'), w = Font.width(text) + 10, x = W - w - 4, y = saying ? 34 : 4;
    r(g, 'rgba(8,10,12,.82)', x, y, w, 13); r(g, here || left <= 30 ? RED : SIDES.robot, x, y + 13, w, 1); Font.draw(g, text, x + 5, y + 4, here ? RED : left <= 30 && time % 1 < 0.5 ? '#ffffff' : left <= 30 ? RED : '#f4f1e4');
  }
  let tick = 0;                                    // the last 10 seconds can be heard
  function ticking() { const { raid } = war; if (!raid || raid.done || raid.foes.length) return; const left = Math.ceil(raid.left); if (left !== tick && left <= 10 && left > 0) Sound.tone(880, 880, 0.05, 0.04); tick = left; }
  // How much vintage is left, once anyone's been to the museum, and how many rebels could still be quarterbacks
  const SPARK = '#c0a0ff', spark = (g, x, y) => { for (const [i, j, w] of [[3, 0, 2], [2, 1, 2], [1, 2, 2], [0, 3, 5], [2, 4, 2], [1, 5, 2], [1, 6, 1]]) r(g, SPARK, x + i, y + j, w, 1); };      // tech
  function stores(g) {
    const x = W - 82, y = VIEW + 3; r(g, '#33382f', x - 3, y, 2, 31); if (!base().open) return;
    if (base().parts) {                            // the three of them, closer together
      r(g, '#b07c44', x, y + 1, 7, 6); r(g, '#d8a058', x, y + 1, 7, 1); r(g, '#4c3420', x + 3, y + 2, 1, 5); Font.draw(g, '' + base().vintage, x + 10, y + 2, base().vintage ? '#ffffff' : RED);
      spark(g, x + 1, y + 11); Font.draw(g, '' + base().tech, x + 10, y + 12, base().tech ? '#ffffff' : GOLD);
      r(g, SIDES.human, x + 2, y + 21, 3, 3); r(g, SIDES.human, x, y + 25, 7, 3); Font.draw(g, '' + base().rebels(), x + 10, y + 22, base().rebels() ? '#ffffff' : GOLD); return;
    }
    r(g, '#b07c44', x, y + 3, 7, 6); r(g, '#d8a058', x, y + 3, 7, 1); r(g, '#4c3420', x + 3, y + 4, 1, 5); Font.draw(g, '' + base().vintage, x + 10, y + 4, base().vintage ? '#ffffff' : RED);
    r(g, SIDES.human, x + 2, y + 16, 3, 3); r(g, SIDES.human, x, y + 20, 7, 3); Font.draw(g, '' + base().rebels(), x + 10, y + 17, base().rebels() ? '#ffffff' : GOLD);
  }
  function sitePanel(g) {
    const { name, cost, holds } = BUILDS[site.kind], f = frames[site.kind], k = Math.min(31 / f[3], 31 / f[4]); r(g, '#26341c', 1, VIEW + 3, 31, 31); g.save(); g.translate(1 + (31 - f[3] * k) / 2, VIEW + 3 + (31 - f[4] * k) / 2); g.scale(k, k); g.imageSmoothingEnabled = true; stamp(g, site.kind, f[5], f[6]); g.restore(); r(g, '#33382f', 32, VIEW + 3, 2, 31);
    const tight = !!menuOf && roomy(), two = tight && name.includes(' '); (two ? [name.slice(0, name.lastIndexOf(' ')), name.slice(name.lastIndexOf(' ') + 1)] : [name]).forEach((s, i) => Font.draw(g, s, 38, VIEW + (tight ? 5 : 7) + i * 7, '#ffffff')); const job = site.jobs[0], lines = !site.done ? [site.got + '/' + cost, 'VINTAGE'] : site === base().home && !base().open ? ['NOBODY\'S BEEN HERE YET.'] : holds ? [site.inside + '/' + holds + ' REBELS', 'WHOEVER GOES IN IS A REBEL AGAIN.'] : job ? [TRAINS[job.kind].rebel && !job.signed ? (base().coming(job) ? 'REBEL COMING' : 'NEEDS A REBEL') : job.got < TRAINS[job.kind].cost ? 'NEEDS VINTAGE' : TRAINS[job.kind].learn ? 'LEARNING' : 'TRAINING', site.jobs.length + ' IN LINE'] : ['READY'];
    if (tight && !two && lines.length) lines.splice(0, 1, ...lines[0].split(' '));      // the menu's in the way of a long one
    lines.forEach((s, i) => Font.draw(g, s, 38, VIEW + (two ? 20 + i * 7 : tight ? 14 + i * 7 : 16 + i * 9), i && (!tight || two || i === lines.length - 1) ? '#8a9080' : GREEN));
    if (menuOf) r(g, '#33503a', menuLeft(), VIEW + 4 + menuOf.spot * rowTall() - (rowTall() < 10 ? 1 : 0), 169 - menuLeft(), Math.min(9, rowTall() + 1));      // under all the words
    if (menuOf) menuOf.rows.forEach(({ text, cost, tech, rebel }, i) => { const tall = rowTall(), left = menuLeft(), y = VIEW + 4 + i * tall - (tall < 10 ? 1 : 0), on = menuOf.spot === i, to = priced() ? 161 : 168, can = (!cost || base().spare() >= cost) && (!tech || base().tech >= tech) && (!rebel || base().rebels() > 0); Font.draw(g, text, left + 2, y + 2, !can ? '#6a7064' : on ? '#ffffff' : '#c8ccb8'); if (cost) Font.draw(g, '' + cost, to, y + 2, can ? GOLD : '#6a7064', 1, 1); if (tech) Font.draw(g, '' + tech, 168, y + 2, can ? SPARK : '#6a7064', 1, 1); if (rebel) { r(g, can ? SIDES.human : '#6a7064', to - 12, y + 1, 3, 3); r(g, can ? SIDES.human : '#6a7064', to - 14, y + 5, 7, 2); } });      // and a rebel
  }
  function caption(g) {
    const { text, t } = saying, k = Math.min(1, t * 6, (6.5 - t) * 4), h = 7 + text.length * 9, y = Math.round(-h + k * (h + 3)); r(g, 'rgba(8,10,12,.82)', 4, y, W - 8, h); r(g, SIDES[mine], 4, y + h, W - 8, 1);
    text.forEach((s, i) => Font.draw(g, s, W / 2, y + 5 + i * 9, '#f4f1e4', 1, 0.5));
  }
  function pointer(g) {
    const { x, y } = arrow, who = at(x, y);
    if (who && !who.car && !boxed() && !placing) {
      const c = who.hides ? GOLD : !ours(who) || chosen.length && !war.friends(who, chosen[0]) ? RED : GREEN, u = Math.round(who.x - camera.x), v = Math.round(who.y - camera.y - looks[who.kind].middle), s = 11 + (looks[who.kind].wide || 0) + Math.round(Math.sin(time * 9));
      for (const i of [-1, 1]) for (const j of [-1, 1]) { r(g, c, i < 0 ? u - s : u + s - 4, v + j * s, 5, 1); r(g, c, u + i * s, j < 0 ? v - s : v + s - 4, 1, 5); }
    }
    const X = Math.round(x), Y = Math.round(y);
    for (let j = 0; j < 10; j++) { r(g, '#000000', X - 1, Y + j - 1, Math.min(j, 7) + 3, 3); } for (let j = 0; j < 9; j++) r(g, j < 7 ? '#e8f4d0' : '#9ab07a', X, Y + j, j < 7 ? j + 1 : 9 - j, 1);
  }
  const shout = (g, text, y, color, size) => { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2], [0, 2]]) Font.draw(g, text, W / 2 + i * Math.min(size, 2), y + j * Math.min(size, 2), '#0c1008', size, 0.5); Font.draw(g, text, W / 2, y, color, size, 0.5); };

  return {
    update(dt, pad) {
      time += dt; since += dt; shake -= dt;
      if (page === 'title' || page === 'menu') { look(384 + Math.sin(time * 0.13) * 180, 350 + Math.sin(time * 0.19) * 110); war.update(dt); if (page === 'menu') menuUpdate(dt, pad); else if (pad.hit.action && since > 0.3) menu(); return; }
      if (page === 'card') { if (pad.hit.action && since > 0.4) nextCard(); return; }
      if (page === 'scene') { sceneUpdate(dt, pad); return; }
      if (pause) { pauseUpdate(pad); return; }
      if (page === 'play' && pad.action && pad.fire && (pad.hit.action || pad.hit.fire)) { pause = { spot: 0 }; grip = null; going = null; Sound.tone(300, 200, 0.1, 0.04); return; }
      for (const m of marks) m.t += dt; marks = marks.filter(m => m.t < 0.6); for (const b of beams) b.t += dt; beams = beams.filter(b => b.t < 0.2); for (const b of bits) b.t += dt; bits = bits.filter(b => b.t < (b.claw ? 0.16 : 0.5));
      for (const s of spotted) s.t += dt; spotted = spotted.filter(s => s.t < 1.2 && war.up(s.who));
      if (told) told.t += dt; if (site && !base().buildings.includes(site)) closed(); const busy = page === 'play' && (menuOf || placing);
      if (busy) { if (menuOf) menuKeys(pad); else if (pad.hit.fire) { placing = null; Sound.tone(300, 200, 0.06, 0.03); } else if (pad.hit.action) putDown(); }
      if (page === 'play' && !busy) hold(dt, pad); if (!menuOf) steer(dt, pad); scans(dt); hear(war.update(dt));
      if (page === 'over') { grip = null; if (pad.hit.action && since > 1) after(); return; }
      if (pad.hit.fire && !busy) { site = null; going = { x: arrow.x, y: arrow.y, t: 0 }; }
      if (going && ((going.t += dt) > 0.07 || !pad.fire)) { const { x, y } = going; going = null; order(x, y); }
      ticking(); follow(dt); if (page !== 'play') return; const left = war.left(), lost = mine && !left.includes(mine) && !(mission() || {}).lost || !won && !!(mission() || {}).lost && mission().lost(war);      // a campaign's also over when your own side is gone, whoever's still there
      if (left.length < 2 && !(mission() || {}).won || lost || won) { if (lost) crowd.loss(0.6); else crowd.victory(0.6); if (mine) { fresh = fresh || !played()[mine]; if (!played()[mine]) Save.write('start-crap', { ...played(), [mine]: true }); reward(mine, 20); } saying = null; turn('over'); }
    },
    point(x, y) {                                  // the mouse: the arrow jumps there. on the little map, so do you
      onChart = false; pull = null;
      if (page === 'menu') { const i = over(x, y); if (i < 0) return false; light(i); return true; }
      if (page === 'card') return true;
      if (page !== 'play') return true;
      if (pause) { const i = rowAt(x, y); if (i < 0) return false; pause.spot = i; return true; }
      if (menuRow(x, y) >= 0) { menuOf.spot = menuRow(x, y); return true; }
      if (y >= VIEW) { if (x >= W - 48) glide(x, y); return false; }
      if (menuOf) { menuOf = null; site = null; }      // never mind the menu
      arrow = { x, y }; moused = true; return true;
    },
    drag(x, y, button) {                           // the mouse, with a button held. SELECT's draws a box. GO's pulls the map along, if nobody's picked
      if (page !== 'play' || pause || button !== 'fire' && !grip) return; const from = pull || arrow;
      if (button === 'fire' && !chosen.length) { camera.x = clamp(camera.x + from.x - x, 0, map.W - W); camera.y = clamp(camera.y + from.y - y, 0, map.H - VIEW); pull = { x, y }; }
      arrow = { x: clamp(x, 0, W - 1), y: clamp(y, 0, VIEW - 1) };
    },
    slide(x, y) { if (page === 'play' && !pause) { if (onChart) glide(x, y); else trace(x, y); } },      // the mouse or a finger, still down on the little map: the view keeps up. or a finger on the big one
    sliding: () => page === 'play' && !pause,
    hover(x, y) { if (page === 'play') { arrow = { x: clamp(x, 0, W - 1), y: clamp(y, 0, VIEW - 1) }; moused = true; } },                       // the mouse, just moving. the arrow goes with it
    pan(dx, dy) {                                  // 2 fingers. the map goes where they go
      finger = null; onChart = false; if (grip && grip.finger) grip = null; if (page !== 'play' || pause) return;
      camera.x = clamp(camera.x - dx, 0, map.W - W); camera.y = clamp(camera.y - dy, 0, map.H - VIEW);
    },
    lift: poke,
    tap(x, y) {
      onChart = false; finger = null; if (grip && grip.finger) grip = null;
      if (page === 'title') { menu(); return; }
      if (page === 'menu') { const i = over(x, y); if (i >= 0 && since > 0.2) pick(i); return; }
      if (page === 'card') { if (since > 0.4) nextCard(); return; }
      if (page === 'scene') { hurry(); return; }
      if (page === 'over') { if (since > 1) after(); return; }
      if (pause) { const i = rowAt(x, y); if (i >= 0) choice(i); return; }
      if (menuRow(x, y) >= 0) { menuOf.spot = menuRow(x, y); menuOf.rows[menuOf.spot].go(); return; }
      if (y >= VIEW) { if (x >= W - 48) glide(x, y); else if (placing) placing = null; return; }
      finger = { x, y };
    },
    draw(g) {
      if (page === 'card') { cardDraw(g); return; }
      world(g);
      if (page === 'title') { shout(g, 'START CRAP', 44, '#ffb040', 5); shout(g, 'EVERYONE WAS GETTING ALONG.', 82, '#f4f1e4', 1); if (time % 1 < 0.7) shout(g, Input.touch ? 'TAP TO START' : 'PRESS SELECT', 186, '#ffffff', 2); return; }
      if (page === 'menu') { menuDraw(g); return; }
      if (page === 'scene') { sceneDraw(g); return; }
      if (saying) caption(g); if (page === 'play') alarm(g); panel(g);
      if (pause) pauseDraw(g); else if (page === 'play' && !menuOf) pointer(g);      // a menu has the directions to itself, so there's no arrow
      if (page === 'over' && since > 0.8) { const [side] = war.left(); shout(g, won ? mission().cheer || 'THEY GOT OUT' : (mission() || {}).fail ? mission().fail : mine && side !== mine && !war.left().includes(mine) ? mine.toUpperCase() + 'S LOSE' : side ? side.toUpperCase() + 'S WIN' : 'NOBODY WINS', 60, '#ffb040', 3); if (time % 1 < 0.7) shout(g, (mission() || {}).again && !won ? Input.touch ? 'TAP TO TRY AGAIN' : 'SELECT TRIES AGAIN' : Input.touch ? 'TAP TO GO ON' : 'PRESS SELECT', 150, '#ffffff', 1); }
    },
    playing: () => page !== 'title',
    state: () => ({ site, menuOf, placing, told, pickSite, page, card, pause, mine, spot, show, war, chosen, arrow, camera, level, later, saying, won, act }),                      // for testing
  };
};
