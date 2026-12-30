'use strict';
// "Parent didn't know games sold separately." In 1986 GLN wants a game machine, the Master Plan, and gets one, and no games, because nobody knew to buy any.
//   1. GLN is in the bedroom with a magazine. The first page is an ad for the Master Plan.
//   2. So GLN asks for one. The parents say OK, and go to bed. Going to bed makes it the next day.
//   3. The present is on the rug in the living room. Opening it is all there is to do.
//   4. There's no game in the box. The TV says NO GAME.
//   5. The parents have to hear about it. They didn't know, and ask what else was in the box. Only then is the manual in there. Asking again gets a different answer every time.
//   6. The manual's last page has a secret: how to start the game that's inside the machine (games/snail-mail).
//   7. With all the letters delivered, that's the story, and GOAT comes out of the TV, with a memento of all this. It's the first thing that flies out of anywhere, so it's a surprise. Until then there's no town, and no other years.
//   8. Back from a look at the main street, where the arcade is a clothing store, GOAT says to sleep for a few years. The bed goes to the next big change (places/home.js).
// What has happened is in the world: has.console, knows.read, knows.wished, knows.slept, knows.opened, knows.searched, knows.told, GOAT, and how many letters there have been (Save, 'letters'). The living room itself is in places/home.js.
AtHome.gln = (() => {
  const { at, flat, faceX, faceY, box, solid } = Iso, GAME = 'snail-mail', AT = 'living room ' + GAME, BOX = [8, 2], CHILD = 15;
  const r = (p, c, x, y, w, h) => { p.fillStyle = c; p.fillRect(x, y, w, h); }, knows = () => Today.world.you.knows, sent = () => Save.read('letters') || 0, solved = () => sent() > 0;      // solved: they've found the game
  const heard = ({ you }) => !!(you.knows.told || you.goat), told = () => heard(Today.world);      // have the parents heard that there's no game?

  const got = ({ you }) => !!(you.knows.slept || you.knows.opened || you.goat), waiting = () => !!Today.world.you.has.console && !got(Today.world);      // got: is it there yet? waiting: it's 1986, and it isn't

  // ---- the manual ----
  const PAGES = () => [
    ['MASTER PLAN', '', 'OWNER\'S MANUAL', '', 'PLEASE READ ALL OF IT.', 'NOBODY EVER DOES.'],
    ['HOW TO BEGIN', '1. PLUG THE MASTER PLAN INTO THE WALL.', '2. PLUG IT INTO THE TV.', '3. PUT IN A GAME. GAMES ARE SOLD SEPARATELY.', '4. THAT IS WHY IT IS THREE STEPS, AND THEN A TRIP TO THE STORE.'],
    ['TAKING CARE OF IT', 'DO NOT GET JUICE ON IT.', 'DO NOT LET THE DOG HAVE A TURN.', 'DO NOT SHAKE IT TO SEE IF THERE IS A GAME INSIDE.'],
    ['GAMES YOU COULD HAVE', 'OUT RAN', 'FANTASTIC PHONE', 'ALICE KID IN MIRACLE WHIRLED', 'HANG UP', 'EACH ONE SOLD SEPARATELY.'],
    ['IF SOMETHING IS WRONG', 'NO PICTURE: TURN ON THE TV.', 'A PICTURE, BUT NO GAME: SEE "HOW TO BEGIN," STEP 3.', 'STILL NO GAME: TURN THE PAGE.'],
    ['ONE MORE THING', 'TAKE OUT ANY GAME, AND TURN IT ON. WHILE THE NAME IS ON THE SCREEN, HOLD UP, AND PRESS 1 AND 2 TOGETHER.', 'WE ARE NOT SAYING WHY.', ...(Input.touch ? [] : ['(YOUR KEYS: UP, X, AND Z.)'])],
  ];
  function openManual() {
    const W = 214, H = 142; let n = 0, corner = null;
    const leave = () => { Sound.hiss(0.08, 0.02); Engine.pop(); };
    const go = by => { const last = PAGES().length - 1; if (n + by > last) { leave(); return; } if (n + by < 0) return; n += by; Sound.hiss(0.1, 0.03); };
    Sound.hiss(0.12, 0.03);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 12), h / (H + 12)) * 4) / 4),
      update() { if (Input.hit('cancel')) leave(); else if (Input.hit('left') || Input.hit('up')) go(-1); else if (['right', 'down', 'action', 'fire'].some(Input.hit)) go(1); },
      pointer(type, x, y) {
        if (type !== 'down' || !corner) return;
        x -= corner[0]; y -= corner[1];
        if (x < 0 || y < 0 || x >= W || y >= H) leave(); else go(x < W * 0.35 ? -1 : 1);
      },
      draw(g, gw, gh) {
        const x = Math.floor((gw - W) / 2), y = Math.floor((gh - H) / 2), mid = x + W / 2, [title, ...lines] = PAGES()[n], cover = !n, ink = cover ? '#f4f1e4' : '#23232e';
        corner = [x, y];
        r(g, 'rgba(6,6,18,.75)', 0, 0, gw, gh); r(g, '#101018', x - 2, y - 2, W + 4, H + 4); r(g, cover ? '#23232e' : '#f4f1e4', x, y, W, H); r(g, '#d8483c', x, y, W, cover ? 40 : 3);
        for (let i = 0; i < W; i += 8) r(g, cover ? '#2c2c3a' : '#e8e4d8', x + i, y + H - 18, 1, 18);
        Font.draw(g, title, mid, y + 14, cover ? '#ffffff' : '#c03a2a', 2, 0.5);
        let top = y + (cover ? 50 : 36);
        for (const line of lines) { for (const l of Font.wrap(line, W - 28)) { if (cover) Font.draw(g, l, mid, top, ink, 1, 0.5); else Font.draw(g, l, x + 14, top, ink); top += 9; } top += 5; }
        Font.draw(g, (n + 1) + ' OF ' + PAGES().length, mid, y + H - 11, '#8a8698', 1, 0.5);
        for (let i = 0; i < 4; i++) { if (n) r(g, '#8a8698', x + 9 + i, y + H - 9 - i, 1, i * 2 + 1); if (n < PAGES().length - 1) r(g, '#8a8698', x + W - 10 - i, y + H - 9 - i, 1, i * 2 + 1); }
      },
    });
  }

  // ---- the parents ----
  const ASKED = [
    '"A GAME COSTS HOW MUCH? WE JUST GOT YOU ONE. IT IS RIGHT THERE."', '"MAYBE FOR YOUR BIRTHDAY." YOUR BIRTHDAY IS VERY FAR AWAY.',
    '"WE WILL SEE." THAT MEANS NO.', '"DID YOU TRY TURNING IT OFF AND ON?"', '"THERE WAS A MANUAL. DID ANYONE READ IT? WE DID NOT."',
  ];
  let asked = 0, tried = false, cheer = 0, sorry = null, missing = null;      // cheer: until when they're happy about how it's going. sorry: { at, until }, when their hands are on their heads. missing: the TV said that there's no game, and GLN is 'about' to say so, or has 'said' it
  function ask(place) {
    if (waiting()) {
      if (!knows().read) place.say('"DID YOU SEE? YOUR NEW MAGAZINE CAME. IT IS IN YOUR ROOM."');
      else if (!knows().wished) { Today.did({ did: 'wished' }); place.say('"A MASTER PLAN? IS THAT A GAME? OK, WE WILL SEE WHAT WE CAN DO. NOW GO TO BED!"'); }
      else place.say(['"WE SAID OK! GO TO BED!"', '"IT WILL NOT COME ANY FASTER IF YOU STAY UP."'][asked++ % 2]);
    } else if (!knows().opened) place.say('"GO ON, OPEN IT! IT IS THE ONE YOU WANTED. WE ASKED AT THE STORE."');
    else if (solved()) place.say(['"WHERE DID YOU GET THAT GAME?" "IT WAS INSIDE." "INSIDE WHAT?"', '"SEE? WE KNEW IT CAME WITH ONE."', '"ONE MORE LETTER, AND THEN BED."'][asked++ % 3]);
    else if (!knows().searched && !tried) place.say('"IT\'S PLUGGED IN NEXT TO THE TV. WHAT ARE YOU GOING TO PLAY FIRST?"');
    else if (!told()) { asked = 0; Today.did({ did: 'told' }); place.say('"THE GAMES ARE EXTRA? BUT THE BOX SAID IT IS A SYSTEM! WAS THERE NOTHING ELSE IN THERE? LOOK AGAIN!"'); groan(0.9, 0.5); }
    else place.say(ASKED[asked++ % ASKED.length]);
  }
  const PARENTS = [{ x: 3, y: 2, dir: 0, shirt: 'TEAL', pants: 'KHAKI' }, { x: 10, y: 3, dir: 2, shirt: 'YELLOW', pants: 'BROWN' }];
  const looks = new Map();                           // they have the skin that was picked for the player
  function lookOf(n) {
    const skin = (Save.read('look') || {}).skin, key = skin + ' ' + n;
    if (!looks.has(key)) looks.set(key, Mannequin.model('gln', { skin, shirt: PARENTS[n].shirt, pants: PARENTS[n].pants }, 99));
    return looks.get(key);
  }
  const happy = () => performance.now() < cheer;
  function groan(power, after = 0) {                 // the parents, that many seconds from now
    cheer = 0; sorry = { at: performance.now() + after * 1000, until: performance.now() + (after + 1.2 + power * 1.2) * 1000 };
    setTimeout(() => Sound.groan(power), after * 1000);
  }
  const pose = n => { const now = performance.now() - n * 250; return happy() ? 'cheer' : sorry && now >= sorry.at && now < sorry.until ? 'dismay' : 'stand'; };      // one a moment after the other
  const family = facts => ({
    victory(power) { cheer = performance.now() + 900 + power * 1200; Sound.hiss(0.3 + power * 0.4, 0.015); }, loss: power => groan(power), tension() { },
    empty() { if (knows().searched || told() || missing) return; missing = 'about'; Sound.groan(0.7); },      // only GLN: the parents don't know what it means yet
    watchers: () => (facts.child ? PARENTS.map((p, n) => ({ who: p, look: lookOf(n), adult: true, side: n ? 1 : -1, phase: pose(n), lift: happy() ? Math.round(Math.abs(Math.sin(performance.now() / 90)) * 3) : 0 })) : []),
  });

  // ---- the night before ----
  function read(place) {
    if (!waiting() || knows().read) return;
    Today.did({ did: 'read' }); place.cheer('A MASTER PLAN! I HAVE TO ASK FOR ONE!');
  }
  function sleep(place) {
    if (!waiting()) { if (Goat.met) return false; place.say('I JUST WOKE UP! ' + (knows().opened ? 'AND THERE HAS TO BE A GAME IN THERE SOMEWHERE.' : 'AND SOMETHING IS IN THE LIVING ROOM.')); return true; }
    if (!knows().wished) place.say(knows().read ? 'I CAN\'T SLEEP YET. I HAVE TO ASK FOR A MASTER PLAN!' : 'NOT TIRED. THERE IS A NEW MAGAZINE TO READ.');
    else Story.night(() => { asked = 0; Today.did({ did: 'slept' }); place.enter(3, 1, 1); place.say('IT IS MORNING! IS SOMETHING IN THE LIVING ROOM?'); });
    return true;
  }

  // ---- after GOAT ----
  // With the arcade closed there's little to do in town, so once GLN has seen that, GOAT has an idea. It's in the journal too
  function street(place) {
    if (!Goat.met || !knows().strolled || knows().bored || Today.world.buildings.arcade.use === 'arcade') return;
    Today.did({ did: 'bored' }); place.talk('THIS TOWN ISN\'T VERY MUCH FUN RIGHT NOW. PERHAPS WE SHOULD SLEEP FOR A FEW YEARS.');
  }

  // ---- the present, and what was in it ----
  const [BX, BY] = BOX, MX = 7;
  const present = solid(BX, BY, 1, 1, 40, g => {
    const paper = c => (p, w, h) => { r(p, c, 0, 0, w, h); for (let j = 3; j < h; j += 6) for (let i = j % 12 ? 2 : 5; i < w; i += 6) r(p, '#ffe08a', i, j, 2, 2); r(p, '#d8344a', (w >> 1) - 1, 0, 3, h); };
    box(g, BX + 0.08, BY + 0.12, BX + 0.92, BY + 0.88, 0, 20, { top: '#5aa8f0', x: paper('#2f6ab0'), y: paper('#3f86d0') });
    flat(g, BX + 0.42, BY + 0.12, BX + 0.58, BY + 0.88, 20, '#ff5a6a'); flat(g, BX + 0.08, BY + 0.42, BX + 0.92, BY + 0.58, 20, '#ff5a6a');
    const [x, y] = at(BX + 0.5, BY + 0.5, 20).map(Math.round); for (const k of [-1, 1]) { r(g, '#d8344a', x + (k < 0 ? -9 : 1), y - 7, 8, 6); r(g, '#ff8a94', x + (k < 0 ? -7 : 3), y - 5, 4, 2); } r(g, '#8f2434', x - 2, y - 5, 4, 5);
  });
  const emptied = manual => solid(BX, BY, 1, 1, 30, g => {      // the empty box, with the manual leaning on it once it's been found
    box(g, BX + 0.08, BY + 0.12, BX + 0.92, BY + 0.88, 0, 16, { top: '#23232e', x: '#b8b4c0', y(p, w, h) { r(p, '#e8e4ec', 0, 0, w, h); for (let i = 0; i < w; i += 4) r(p, '#c8c4d4', i, 0, 1, h); r(p, '#d8483c', 0, 9, w, 3); } });
    flat(g, BX + 0.16, BY + 0.2, BX + 0.84, BY + 0.8, 15, '#101018'); flat(g, BX - 0.12, BY + 0.12, BX + 0.08, BY + 0.88, 16, '#d8d4e0'); flat(g, BX + 0.08, BY - 0.1, BX + 0.92, BY + 0.12, 16, '#f4f1f8');
    if (manual) faceY(g, BX + 0.5, BX + 0.88, BY + 0.96, 0, 9, (p, w, h) => { r(p, '#23232e', 0, 0, w, h); r(p, '#d8483c', 1, 1, w - 2, 3); r(p, '#f4f1e4', 1, 6, w - 2, 1); });
  });
  const boxes = [emptied(false), emptied(true)];
  const machine = solid(MX, 0, 1, 1, 24, g => {      // the game machine, on a milk crate, with a wire to the TV
    const crate = (light, dark) => (p, w, h) => { r(p, light, 0, 0, w, h); for (let i = 2; i < w - 2; i += 4) { r(p, dark, i, 2, 2, 3); r(p, dark, i, 6, 2, 3); } };
    box(g, MX + 0.16, 0.18, MX + 0.94, 0.82, 0, 10, { top: '#5a9ae0', x: crate('#2a5a9a', '#1a3a6a'), y: crate('#3f7cc4', '#24508a') });
    const [x, y] = at(MX + 0.06, 0.4, 13).map(Math.round); for (let i = 0; i < 7; i++) r(g, '#101018', x - i, y + 2 - (i >> 1), 1, 1);
    Consoles['master-plan'].draw(g, MX, 0, 10);
  });
  function open(place) {
    asked = 0; tried = false; missing = null; Today.did({ did: 'opened' }); Sound.hiss(0.5, 0.05);
    place.cheer('A MASTER PLAN! MY VERY OWN GAME MACHINE!');
  }
  function look(place) {
    if (!knows().searched) { Today.did({ did: 'searched' }); place.shock('WIRES. A CONTROLLER. CARDBOARD. WHERE ARE THE GAMES?'); }
    else if (!told()) place.say('STILL NO GAMES IN THERE. MAYBE THEY KNOW WHERE THE GAMES ARE.');
    else openManual();
  }
  const { LETTERS } = SnailMail;
  const born = place => { if (!Goat.met && sent() >= LETTERS) place.meetGoat(6, 0.9, 26, { brings: 'snail-stamp', toward: 2 }); return !Goat.met && sent() >= LETTERS; };      // GOAT comes from somebody's first video game. it lands in front of the TV, where nobody is standing in the way
  function play(place, facts) {
    tried = true;
    Cabinet.open(GAME, family(facts), () => {
      if (missing === 'about') { missing = 'said'; if (!solved()) place.shock('IT SAYS "NO GAME." WHERE ARE THE GAMES?'); }
      if (born(place)) Story.card(Stories.gln.title, ['THERE WAS A GAME IN THERE THE WHOLE TIME.', 'IT ONLY NEEDED SOMEONE TO READ THE MANUAL.', '', 'GLN DELIVERED EVERY LETTER.', 'AND THEN SOMETHING CAME OUT OF THE TV.']);
    }, { at: AT, free: true, art: Games[GAME].art.closeup });
  }

  return {
    read, sleep, street,
    begin() { if (waiting()) Places.bedroom.enter(4, 4, 1); else Places.home.enter(5, 2, 0); },
    paper: () => !Today.grown('gln'),                // no computer until they've grown up
    facts: w => (w.you.has.console ? { child: w.year - w.you.born < CHILD, got: got(w), opened: !!w.you.knows.opened, manual: heard(w) } : null),
    room(facts) {
      return {
        solids: [...(!facts.got ? [] : [facts.opened ? boxes[+facts.manual] : present]), ...(facts.opened ? [machine] : []), ...(facts.child ? PARENTS.map(({ x, y, dir }, n) => ({ x0: x, y0: y, x1: x + 1, y1: y + 1, draw(g) { const [sx, sy] = at(x + 0.5, y + 0.5).map(Math.round); Mannequin.draw(g, lookOf(n), sx, sy, dir, pose(n)); } })) : [])],
        things: [
          ...(!facts.got ? [] : [facts.opened ? { x: BX, y: BY, top: 40, get label() { return knows().searched && told() ? 'MANUAL' : 'LOOK'; }, act: look } : { x: BX, y: BY, top: 50, label: 'OPEN', act: open }]),
          ...(facts.opened ? [{ x: MX, y: 0, dir: 3, top: 44, get label() { return Cabinet.waiting(AT) ? 'RESUME' : 'PLAY'; }, get game() { return solved() ? GAME : undefined; }, act: place => play(place, facts) }] : []),
          ...(facts.child ? PARENTS.map(({ x, y }) => ({ x, y, label: 'ASK', act: ask })) : []),
        ],
        tv: facts.opened ? [5, 6].map(x => ({ x, y: 0, dir: 3, label: 'WATCH', act: place => place.say('JUST STATIC. IT NEEDS SOMETHING TO SHOW. THE MASTER PLAN IS PLUGGED IN, RIGHT BESIDE IT.') })) : null,
        wait: () => !Goat.met && (waiting() ? !knows().read ? 'LATER. THERE IS A NEW MAGAZINE IN MY ROOM!' : !knows().wished ? 'LATER. I HAVE TO ASK FOR A MASTER PLAN!' : 'LATER. IT IS TIME FOR BED.' : !knows().opened ? 'LATER. THERE IS A PRESENT TO OPEN!' : !solved() ? 'LATER. THERE HAS TO BE A GAME IN HERE SOMEWHERE.' : 'LATER. THERE IS MAIL TO DELIVER!'),
        arrive(place) { if (waiting()) return; if (!knows().opened) place.say('"SURPRISE! GO ON, OPEN IT!"'); else born(place); },
      };
    },
  };
})();
