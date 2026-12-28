'use strict';
// Breadline: what you see and hear, and shaping the dough. The rules are in run.js.
// Each push of the joystick adds a lump beside the last one. With the last lump used, the stick slides the loaf along instead.
Games.breadline = {
  title: 'BREADLINE', buttons: { fire: 'UNDO', action: 'BAKE' },
  start(crowd) {
    const W = 256, H = 224, C = 16, { WIDE, TALL, HANDS } = Breadline, LEFT = 56, FLOOR = 216, OVEN = FLOOR - TALL * C, REPEAT = 0.17;
    const NIGHT = '#232a44', DUSK = '#2b3452', INK = '#1a1626', CREAM = '#fff0cc', GOLD = '#ffcf5a', DIM = '#8a90b4';
    const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const { person, bread } = Breadline.draw;                  // art.js
    let run = null, page = 'title', time = 0, since = 0;       // since: how long this page has been up
    let dough = [], ready = false, held = 0, rest = false, way = [0, 0];     // rest: holding the stick does nothing until it's pushed again
    let steps = [], t = 0, rows = [], effects = [], shake = 0, called = false, shown = 0;
    let result = null, told = false, scores = null;

    const turn = to => { page = to; since = 0; };
    const effect = (life, draw) => effects.push({ t: 0, life, draw });
    const across = x => LEFT + x * C, up = y => FLOOR - (y + 1) * C;       // where a square of the board is. row TALL is the lowest of the hands
    function begin() {
      run = Breadline.run(Math.floor(Math.random() * 2 ** 31)); rows = run.rows.map(row => ({ ...row, full: row.full.slice() }));
      steps = []; effects = []; result = null; told = false; called = false; shown = 0; fresh(4); rest = true;
      Sound.tone(330, 660, 0.2); turn('play');
    }
    function fresh(x) { dough = [[x, 1]]; ready = false; rest = true; }

    // ---- shaping ----
    function shape(dt, pad) {
      if (pad.hit.fire && dough.length > 1) { dough.pop(); ready = false; rest = true; Sound.tone(300, 220, 0.07); return; }
      if (pad.hit.action) { if (ready) bake(); else { shake = 0.15; Sound.tone(150, 110, 0.1); } return; }
      const hit = pad.hit, push = hit.left || hit.right ? [pad.x, 0] : hit.up || hit.down ? [0, -pad.y] : null;       // up on the stick is up here
      if (push) { way = push; held = 0; rest = false; }        // a new push always counts, even while rolling from one way to another
      if (!pad.x && !pad.y) { held = 0; rest = false; return; }
      if (way[0] ? !pad.x : !pad.y) { way = pad.x ? [pad.x, 0] : [0, -pad.y]; rest = true; }     // let go of one of two. the other was already counted
      const first = held === 0; held += dt;
      if (rest || !first && held < REPEAT * 1.8) return;
      if (!first) held -= REPEAT;
      const [dx, dy] = way;
      if (ready) {
        if (dx && dough.every(([x]) => x + dx >= 0 && x + dx < WIDE)) { dough = dough.map(([x, y]) => [x + dx, y]); Sound.tone(420, 420, 0.03, 0.03); }
        return;
      }
      // Beside the last lump. If there's dough there already, on past it, which is how a T is made
      let [x, y] = dough[dough.length - 1];
      do { x += dx; y += dy; } while (dough.some(d => d[0] === x && d[1] === y));
      if (y < 0 || y >= HANDS || x < 0 || x >= WIDE) { nudge(x, y); return; }
      add(x, y);
    }
    function nudge(x, y) {                                     // out of room: move everything over, if there's room on the other side
      const dx = x < 0 ? 1 : x >= WIDE ? -1 : 0, dy = y < 0 ? 1 : y >= HANDS ? -1 : 0;
      if (dough.some(d => d[0] + dx < 0 || d[0] + dx >= WIDE || d[1] + dy < 0 || d[1] + dy >= HANDS)) { Sound.tone(150, 110, 0.08); return; }
      dough = dough.map(d => [d[0] + dx, d[1] + dy]); add(x + dx, y + dy);
    }
    function add(x, y) {
      dough.push([x, y]);
      Sound.tone(360 + dough.length * 70, 420 + dough.length * 80, 0.07);
      if (dough.length === run.next[0]) { ready = true; rest = true; Sound.tone(700, 1050, 0.12, 0.04); }
    }

    // ---- what happens after ----
    // Falling: it speeds up at PULL, and smoothly stops speeding up near TOP, both in pixels and seconds
    const PULL = 1700, TOP = 420, SLIDE = 0.19;                // SLIDE: how long the rows take to close up before loose bread falls
    const fallen = s => s <= 0 ? 0 : TOP * (s - TOP / PULL * (1 - Math.exp(-s * PULL / TOP)));
    const falling = far => { let s = 0; while (fallen(s) < far) s += 1 / 120; return s; };       // how long it takes to fall that far
    const LASTS = { land: 0.22, home: 0.75, join: 0.32, stuck: 2.2, closed: 0.8 };
    const lasts = step => step.kind === 'fall' ? step.lasts : step.kind === 'crumble' ? SLIDE + 0.1 + step.lasts : LASTS[step.kind];
    function bake() {
      const cells = dough, { by, feeds } = run.lands(cells), before = rows;
      steps = [{ kind: 'fall', rows: before, cells, by, feeds, lasts: falling(by * C) }, ...run.drop(cells)];
      t = 0; dough = []; Sound.tone(500, 180, 0.25, 0.04); enter();
    }
    function enter() {                                         // the first of the steps has just begun
      const step = steps[0];
      rows = step.rows; t = 0;
      if (step.kind === 'land') Sound.tone(140, 90, 0.1, 0.07);
      if (step.kind === 'home') {
        const at = rows.findIndex(row => step.ids.includes(row.id)), n = step.ids.length;
        shown += step.fed; step.ids.forEach((_, i) => Sound.tone(520 * (1 + (step.chain - n + i) * 0.25), 1040 * (1 + (step.chain - n + i) * 0.25), 0.25));
        effect(1, (g, k) => Font.draw(g, step.chain > 1 ? step.chain + ' LINES! +' + step.fed : '+' + step.fed, across(WIDE / 2), up(at) + 3 - k * 14, step.chain > 1 ? GOLD : '#ffffff', 2, 0.5));
        crowd.moment(step.chain > 2 ? 1 : step.chain > 1 ? 0.6 : 0.35);
      }
      if (step.kind === 'crumble') {                           // rows drop into the space first, and then the loose bread does
        const gone = steps.was || { rows: [], ids: [] }, left = gone.rows.map((row, i) => [row, i]).filter(([row]) => !gone.ids.includes(row.id)).map(([, i]) => i);
        step.from = left; step.lasts = falling(C * Math.max(0, ...step.moved.map(([, y, to]) => y - to))); if (step.moved.length) Sound.tone(260, 160, 0.2, 0.04);
      }
      if (step.kind === 'join') Sound.tone(200, 260, 0.1, 0.04);
      if (step.kind === 'stuck') { shake = 0.4; Sound.tone(260, 130, 0.5, 0.06); }
      if (step.kind === 'closed') { shake = 0.5; Sound.tone(300, 60, 0.8, 0.06); }
    }
    function animate(dt) {
      t += dt;
      const step = steps[0];
      if (t < lasts(step)) return;
      const rest = steps.slice(1);
      if (step.kind === 'home') rest.was = step;
      steps = rest;
      if (steps.length) { enter(); return; }
      rows = run.rows.map(row => ({ ...row, full: row.full.slice() }));
      if (run.over) { close(); return; }
      const high = rows.length;
      if (high >= TALL - 1 && !called) { called = true; crowd.gather(true); } else if (high < TALL - 3 && called) { called = false; crowd.gather(false); crowd.moment(0.6); }
      fresh(4);
    }
    function close() {
      if (called) crowd.gather(false);
      crowd.groan(Math.min(1, 0.4 + run.loaves * 0.01));
      result = Scores.submit('breadline', run.fed); told = false; turn('closed');
    }

    // ---- drawing ----
    function board(g) {
      r(g, NIGHT, 0, 0, W, H);
      for (let x = 0; x < WIDE; x++) r(g, x % 2 ? DUSK : '#28304c', across(x), OVEN, C, TALL * C);
      r(g, '#f4e4c0', LEFT, 0, WIDE * C, OVEN);                // the bakery
      for (let x = 0; x < WIDE; x++) for (let y = 0; y < HANDS; y++) r(g, (x + y) % 2 ? '#efdcb2' : '#f4e4c0', across(x), up(TALL + y), C, C);
      const hot = 0.5 + 0.5 * Math.sin(time * 5);
      r(g, '#7a3a24', LEFT - 4, OVEN - 2, WIDE * C + 8, 5); r(g, hot > 0.5 ? '#ffb040' : '#ff8a3a', LEFT, OVEN, WIDE * C, 1);
      r(g, INK, LEFT - 1, 0, 1, FLOOR); r(g, INK, LEFT + WIDE * C, 0, 1, FLOOR); r(g, '#4a5270', LEFT - 4, FLOOR, WIDE * C + 8, 2);
    }
    function queue(g, eager = []) {
      const step = steps[0], k = step ? Math.min(1, t / lasts(step)) : 1, list = step && step.kind === 'crumble' ? step.before : rows;
      g.save(); g.beginPath(); g.rect(LEFT, OVEN + 3, WIDE * C, TALL * C - 3); g.clip();
      list.forEach((row, y) => {
        let dx = 0, y0 = y, hop = 0;
        const going = step && step.kind === 'home' && step.ids.includes(row.id);
        if (going) { dx = Math.max(0, k - 0.35) ** 2 * 420; }
        if (step && step.kind === 'crumble' && step.from.length) y0 = y + ((step.from[y] ?? y) - y) * (1 - Math.min(1, t / SLIDE));
        if (step && step.kind === 'join') y0 = y - (1 - k);
        for (let x = 0; x < WIDE; x++) {
          const px = across(x) + dx, py = up(y0);
          if (row.people) {
            if (going) hop = Math.round(Math.abs(Math.sin(t * 14 + x)) * 3);
            const looks = eager.some(([ex, ey]) => ex === x && ey === y);
            person(g, px, py - hop, row.id * 9 + x, row.full[x] ? 'fed' : looks ? 'eager' : 'hungry', time);
          } else if (row.full[x]) {
            let fall = 0;
            if (step && step.kind === 'crumble') { const m = step.moved.find(([mx, my]) => mx === x && my === y); if (m) fall = Math.min((m[1] - m[2]) * C, fallen(t - SLIDE)); }
            const is = (i, j) => !!(list[y + j] && !list[y + j].people && list[y + j].full[x + i]);
            bread(g, px, Math.min(py + fall, FLOOR - C), fall ? [] : [is(-1, 0), is(1, 0), is(0, 1), is(0, -1)], 1);
          }
        }
      });
      g.restore();
    }
    function loaf(g, cells, down, baked) {
      const has = (x, y) => cells.some(c => c[0] === x && c[1] === y);
      for (const [x, y] of cells) { const py = up(TALL + y) + down; bread(g, across(x), py, [has(x - 1, y), has(x + 1, y), has(x, y + 1), has(x, y - 1)], py + C / 2 > OVEN ? 1 : baked); }
    }
    function sides(g) {
      // Dough on its way. How much, but not what to do with it
      Font.draw(g, 'DOUGH', 26, 6, DIM, 1, 0.5);
      const slide = steps[0] && steps[0].kind === 'land' ? 1 - Math.min(1, t / LASTS.land) : 0, coming = steps[0] && steps[0].kind === 'fall' ? run.next.slice(0, 3) : run.next.slice(1);
      r(g, '#3a4058', 8, 16, 36, 104); for (let y = 0; y < 13; y++) r(g, '#4a5270', 8, 16 + (y * 8 + 104 - Math.floor(slide * 32)) % 104, 36, 1);
      g.save(); g.beginPath(); g.rect(4, 16, 44, 104); g.clip();
      if (slide) coming.unshift(run.next[0]);                  // the one just handed to you, on its way off the end
      coming.forEach((n, i) => {
        const y = 88 - (slide ? i - 1 : i) * 33 - slide * 33;  // the next one is at the bottom, nearest the count of what's left
        r(g, INK, 10, y, 32, 26); r(g, '#a8703a', 11, y + 1, 30, 24); r(g, '#c89050', 11, y + 1, 30, 3); r(g, '#7a4a24', 11, y + 13, 30, 1);
        for (let d = 0; d < n; d++) { const dx = 26 - n * 2.5 + d * 5; r(g, '#fff6e0', dx, y + 6, 4, 4); }
        Font.draw(g, '' + n, 26, y + 16, '#fff0cc', 1, 0.5);
      });
      g.restore();
      if (dough.length) { const n = run.next[0] - dough.length; Font.draw(g, 'LEFT', 26, 130, DIM, 1, 0.5); Font.draw(g, '' + n, 26, 139, n ? '#ffffff' : GOLD, 3, 0.5); }

      const X = 230;
      Font.draw(g, 'FED', X, 6, DIM, 1, 0.5); Font.draw(g, '' + shown, X, 15, GOLD, shown > 99 ? 2 : 3, 0.5);
      Font.draw(g, 'NEXT', X, 44, DIM, 1, 0.5); Font.draw(g, 'LINE IN', X, 52, DIM, 1, 0.5);
      const due = Math.max(1, run.due);
      for (let i = 0; i < due; i++) bread(g, X - due * 9 + 1 + i * 18, 62, [], 1);
      Font.draw(g, due > 1 ? due + ' LOAVES' : '1 LOAF', X, 82, due > 1 ? '#ffffff' : '#ff9a7a', 1, 0.5);
      Font.draw(g, 'LINES', X, 104, DIM, 1, 0.5); Font.draw(g, 'HOME', X, 112, DIM, 1, 0.5); Font.draw(g, '' + run.home, X, 121, '#ffffff', 2, 0.5);
    }
    function play(g) {
      const step = steps[0], landing = ready && !step ? run.lands(dough) : null;
      board(g);
      if (rows.length >= TALL - 1 && time % 0.6 < 0.3) { r(g, '#ff5a4a', LEFT, OVEN + 3, WIDE * C, 1); Font.draw(g, 'NO MORE ROOM', across(WIDE / 2), OVEN + 5, '#ff8a7a', 1, 0.5); }
      queue(g, landing ? landing.feeds : step && step.kind === 'fall' ? step.feeds : []);      // mouths stay open until it lands
      if (step && step.kind === 'stuck') {
        if (t % 0.4 < 0.25) for (const [x, y] of step.blocked) { const px = across(x), py = up(y); for (const [i, j, w, h] of [[0, 0, C, 1], [0, C - 1, C, 1], [0, 0, 1, C], [C - 1, 0, 1, C]]) r(g, '#ff5a4a', px + i, py + j, w, h); }
        r(g, INK, across(0), OVEN - 40, WIDE * C, 28); Font.draw(g, 'BREAD IN THE WAY!', across(WIDE / 2), OVEN - 35, '#ff8a7a', 1, 0.5); Font.draw(g, 'NO LINE CAN GO HOME.', across(WIDE / 2), OVEN - 24, CREAM, 1, 0.5);
      }
      if (step && step.kind === 'fall') loaf(g, step.cells, Math.min(step.by * C, fallen(t)), 0);
      if (dough.length) {
        const wob = shake > 0 ? Math.round(Math.sin(shake * 90) * 2) : 0;
        loaf(g, dough, wob, ready ? 0.4 : 0);
        if (!ready && time % 0.5 < 0.3) { const [x, y] = dough[dough.length - 1], px = across(x), py = up(TALL + y); for (const [i, j] of [[0, 0], [C - 3, 0], [0, C - 3], [C - 3, C - 3]]) r(g, '#d0502c', px + i, py + j, 3, 3); }
        if (run.loaves < 3 && rows.length < 6) Font.wrap(ready ? 'SLIDE IT OVER THE HUNGRY ONES, THEN PRESS BAKE' : 'PUSH THE STICK TO SHAPE YOUR DOUGH. USE IT ALL!', 130).forEach((line, n) => Font.draw(g, line, across(WIDE / 2), OVEN + 14 + n * 9, CREAM, 1, 0.5));
      }
      sides(g);
      for (const e of effects) e.draw(g, e.t / e.life);
    }
    function press(g, text, y) { const w = Font.width(text) + 12; r(g, GOLD, W / 2 - w / 2, y - 1, 7, 7); Font.draw(g, text, W / 2 - w / 2 + 12, y, '#ffffff'); }
    function title(g) {
      r(g, NIGHT, 0, 0, W, H); r(g, '#f4e4c0', 0, 0, W, 104);
      for (let x = 0; x < W; x += 16) { r(g, x % 32 ? '#fff6e0' : '#d0502c', x, 0, 16, 14); r(g, x % 32 ? '#e8d8b0' : '#a83a20', x + 1, 14, 14, 3); }
      Font.draw(g, 'BREADLINE', W / 2 + 2, 38, '#7a3a24', 6, 0.5); Font.draw(g, 'BREADLINE', W / 2, 36, '#e08a30', 6, 0.5);
      Font.draw(g, 'EVERYBODY GETS SOME, IF YOU SHAPE IT RIGHT.', W / 2, 84, '#7a3a24', 1, 0.5);
      r(g, '#7a3a24', 0, 104, W, 5); r(g, '#ffb040', 0, 106, W, 1);
      const move = time * 12;                                  // the line never ends
      for (let i = -1; i < 17; i++) { const n = i + Math.floor(move / 16); person(g, W - 16 - (i * 16 - move % 16 + 16) + 16, 128, 1000 - n, n % 3 ? 'hungry' : 'fed', time); }
      r(g, '#4a5270', 0, 144, W, 2);
      Font.draw(g, 'FEED A WHOLE LINE, AND IT GOES HOME.', W / 2, 160, CREAM, 1, 0.5);
      Font.draw(g, 'LEFTOVERS CAN FEED THE NEXT ONE.', W / 2, 170, CREAM, 1, 0.5);
      if (time % 1 < 0.7) press(g, 'PRESS THE BUTTON', 194);
    }
    // You can't feed everyone. But that isn't the last word on it
    function closed(g) {
      const some = run.fed > 0, lines = some ? ['YOU FED ' + run.fed + (run.fed === 1 ? ' PERSON.' : ' PEOPLE.'), 'YOU FORGOT TO EAT.', 'THEY DIDN\'T FORGET.'] : ['THE BREAD RAN OUT TODAY.', 'YOU DIDN\'T GET ANY EITHER.', 'SOMEONE SHARED THEIRS.'];
      r(g, '#171c30', 0, 0, W, H);
      for (let i = 0; i < 24; i++) r(g, '#4a5480', i * 53 % W, i * 29 % 90, 1, 1);
      r(g, '#5a3020', 40, 66, 176, 96); r(g, '#7a4430', 40, 66, 176, 3); r(g, '#241a28', 52, 86, 152, 60);
      for (let y = 86; y < 146; y += 6) r(g, '#3a3044', 52, y, 152, 4);                                     // the shutter is down
      for (let x = 40; x < 216; x += 16) r(g, (x - 40) % 32 ? '#c8b890' : '#a03c22', x, 72, 16, 10);
      r(g, '#f4e4c0', 92, 104, 72, 17); Font.draw(g, 'CLOSED', W / 2, 107, '#a03c22', 2, 0.5);
      r(g, '#2a3250', 0, 162, W, 62); r(g, '#3c4668', 0, 162, W, 2);
      lines.forEach((line, i) => { if (since > 0.6 + i * 1.7) Font.draw(g, line, W / 2, 18 + i * 15, i === 2 ? GOLD : '#ffffff', 2, 0.5); });
      const come = Math.min(1, Math.max(0, (since - 3) / 1.6)), many = some ? Math.min(6, Math.ceil(run.fed / 12)) : 1, x = 112;
      r(g, '#8a5a34', x - 4, 182, 24, 4); r(g, '#5a3a24', x - 2, 186, 3, 8); r(g, '#5a3a24', x + 15, 186, 3, 8);           // you, on a crate
      person(g, x, 166, 'baker', since > 5 ? 'eager' : 'hungry', time);
      for (let i = many - 1; i >= 0; i--) { const to = x + 34 + i * 18, px = W + 10 + i * 18 + (to - W - 10 - i * 18) * come; person(g, px, 172 - (come < 1 ? Math.abs(Math.sin(time * 9 + i)) * 2 : 0), i * 7 + 3, 'glad', time); }
      if (come > 0) { const k = Math.min(1, Math.max(0, (since - 4.7) / 0.6)), px = W + 10 + (x + 34 - W - 10) * come - 12; bread(g, px - k * 10, 173, [], 1); }
      if (since > 5.6) press(g, 'HIGH SCORES', 208);
    }
    const seen = () => since > 5.6, next = () => { scores = Scores.screen('breadline', result); told = true; turn('scores'); };

    return {
      update(dt, pad) {
        time += dt; since += dt; shake = Math.max(0, shake - dt);
        for (const e of effects) e.t += dt;
        effects = effects.filter(e => e.t < e.life);
        if (page === 'title') { if (pad.hit.action) begin(); return; }
        if (page === 'closed') { if (pad.hit.action) { if (seen()) next(); else if (since > 0.8) since = 5.6; } return; }
        if (page === 'scores') { scores.update(dt, pad); if (scores.done) turn('title'); return; }
        if (steps.length) animate(dt); else shape(dt, pad);
      },
      tap() { if (page === 'title') begin(); else if (page === 'closed') { if (seen()) next(); else if (since > 0.8) since = 5.6; } else if (page === 'scores') scores.tap(); },
      draw(g) {
        if (page === 'title') { if (since % 14 < 8) title(g); else Scores.draw(g, 'breadline', time); } else if (page === 'closed') closed(g); else if (page === 'scores') scores.draw(g); else play(g);
      },
      leave() {                                                // giving up still counts
        if (page === 'play') { if (called) crowd.gather(false); return run.fed ? Scores.words(Scores.submit('breadline', run.fed)) : ''; }
        return result && !told ? Scores.words(result) : '';
      },
      playing: () => page !== 'title',
      state: () => ({ run, page, dough, ready, busy: steps.length > 0 }),       // for testing
    };
  },
};
// A point is a person fed. A very careful player feeds about 270
Scores.register('breadline', { title: 'BREADLINE', unit: 'PEOPLE FED', color: '#e8a050', top: 243 });
