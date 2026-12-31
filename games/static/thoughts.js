'use strict';
// What crosses the player's mind. So far that's only games: which real one does this remind you of?
//
//   Thoughts.about(name)    what the bubble says for one of Games
//   Thoughts.open(name)     the dialog about it. two chances to name the real game, for a reward, and then the answer is known for good
//   Thoughts.known(name)    has it been revealed?
//   Pixels.earn(n, down)    experience points: how much the character has been through with video games, which fuels their own project. n of them burst out of the middle of the screen, or down real pixels below it, and fly to the meter
//   Pixels.reward(id, n)    n of them for getting somewhere, but only the first time in this story. they're saved right away, and fly at the next shower(). -> was it the first time?
//   Pixels.farther(id, to, n)    the same, for something that's counted, such as nights. only the farthest is saved, and each one past it is worth n. -> was it farther?
//   Pixels.shower(down)     the ones that haven't flown yet, if any
//   Pixels.land()           never mind the show. they're on the meter
//   Pixels.count()          how many you have
//   Pixels.draw(g)          the meter, or nothing while you have none
//   Pixels.scale(w, h)      the size of art pixel the meter is drawn in, so that it and the ones flying to it match. rooms use it too
// A game says what it's really about in its art.js: real is a title from real-games.js.
// All of it is saved (save.js). Wrong guesses too, so leaving doesn't give you your chances back.
const Pixels = (() => {
  const COLORS = ['#ff5fa2', '#ffcf5a', '#5ff0e0', '#7a8cff'], AT = 8, DOWN = 24, BURST = 0.7, WAIT = 0.45, GAP = 0.035, FLY = 0.6;      // AT, DOWN: the meter's corner, under the quarters
  let have = 0, coming = 0;                          // coming: already yours and saved, but still in the air
  const load = () => { const n = Save.read('pixels'); have = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; coming = 0; };
  load(); Save.watch(load);
  const spot = i => [i % 2 * 4, (i >> 1) % 2 * 4];   // where in the icon one of each color goes
  const icon = (g, x, y) => COLORS.forEach((c, i) => { const [a, b] = spot(i); g.fillStyle = c; g.fillRect(x + a, y + b, 3, 3); });
  const scale = (w, h) => Math.max(1, Math.round(Math.sqrt(w * h) / 340));
  function meter(g) {
    const text = '' + (have - coming);
    g.fillStyle = 'rgba(16,16,24,.75)'; g.fillRect(AT, DOWN, Font.width(text) + 19, 13);
    icon(g, AT + 3, DOWN + 3); Font.draw(g, text, AT + 14, DOWN + 4, '#f4f1e4');
  }
  const bank = n => { have += n; coming += n; Save.write('pixels', have); };
  function reward(id, n) {
    const had = Save.read('rewards'), ids = Array.isArray(had) ? had : []; if (ids.includes(id)) return false;
    Save.write('rewards', [...ids, id]); bank(n); return true;
  }
  function farther(id, to, n) {
    const all = Save.read('farthest') || {}, was = all[id] || 0; if (!(to > was)) return false;
    Save.write('farthest', { ...all, [id]: to }); bank((to - was) * n); return true;
  }
  const earn = (n, down) => { bank(n); shower(down); };
  // Goes on top of whatever is open until the last one lands. Any button or tap lands them all at once.
  function shower(down = 0) {
    const n = coming; if (!n) return;
    const bits = Array.from({ length: n }, (_, i) => ({ angle: i * 2.4, far: 18 + 44 * Math.sqrt((i * 7 % n + 0.5) / n), leaves: WAIT + i * GAP, done: false }));
    let time = 0;
    const finish = () => { coming = 0; Engine.pop(); };
    const scene = {
      pixel: scale,
      update(dt) {
        time += dt;
        if (['action', 'fire', 'cancel'].some(Input.hit)) { finish(); return; }
        bits.forEach((b, i) => { if (!b.done && time >= b.leaves + FLY) { b.done = true; coming--; Sound.tone(700 + i * 600 / n, 900 + i * 600 / n, 0.05, 0.02); } });
        if (!coming) finish();
      },
      pointer(type) { if (type === 'down') finish(); },
      draw(g, W, H) {
        meter(g);
        bits.forEach((b, i) => {
          if (b.done) return;
          const out = 1 - (1 - Math.min(1, time / BURST)) ** 3, go = Math.max(0, Math.min(1, (time - b.leaves) / FLY)) ** 2.5, [a, c] = spot(i % 4);       // flung out, slowing down, and pulled in, speeding up
          const x = W / 2 + Math.cos(b.angle) * b.far * out, y = H / 2 + down / scene.px + Math.sin(b.angle) * b.far * out;
          g.fillStyle = COLORS[i % 4]; g.fillRect(Math.round(x + (AT + 3 + a - x) * go), Math.round(y + (DOWN + 3 + c - y) * go), 3, 3);
        });
      },
    };
    Engine.push(scene);
  }
  return {
    count: () => have, earn, reward, farther, shower, land() { coming = 0; }, scale, icon,
    draw(g) { if (have > coming) meter(g); },
  };
})();

const Thoughts = (() => {
  const CHANCES = 2, REWARD = 20, W = 248, ROW = 11, SHOW = 10, LIST = 47;      // SHOW: rows at once. LIST: how far down they start
  const PAPER = '#f4f1e4', INK = '#101018', BLUE = '#35509a', RED = '#c03a4a', GRAY = '#8a8698';
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const plain = text => text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), sorting = it => plain(it.title).replace(/^THE /, '');
  let mind = {};                                     // name -> { known: true } or { wrong: [titles] }
  function load() {
    mind = {};
    for (const [name, it] of Object.entries(Save.read('thoughts') || {})) if (it && typeof it === 'object') mind[name] = it.known === true ? { known: true } : { wrong: Array.isArray(it.wrong) ? it.wrong.filter(t => typeof t === 'string') : [] };
  }
  load(); Save.watch(load);
  const save = () => Save.write('thoughts', mind);
  const known = name => !!(mind[name] && mind[name].known);

  function open(name) {
    const game = Games[name], real = RealGames.find(it => it.title === game.real), list = [{ say: 'LET ME THINK LONGER' }, { say: 'I GIVE UP (NO REWARD)' }, ...RealGames.slice().sort((a, b) => sorting(a) < sorting(b) ? -1 : sorting(a) > sorting(b) ? 1 : a.year - b.year)];
    const wrong = () => (mind[name] || {}).wrong || [], last = list.length - SHOW;
    let page = known(name) ? 'known' : 'ask', cursor = 0, top = 0, time = 0, held = 0, shake = 0, finger = null, box = null;
    const leave = () => { Sound.tone(500, 250, 0.1, 0.04); Engine.pop(); };
    function reveal(how) {                           // how: right, wrong, or up, for giving up
      mind[name] = { known: true }; save(); page = how; time = 0;
      if (how !== 'right') { Sound.tone(300, 150, 0.4, 0.04); return; }
      Today.did({ did: 'guess', id: name });
      [523, 659, 784, 1047].forEach((n, i) => Sound.tone(n, n, 0.2 + i * 0.12, 0.03));
      Pixels.earn(REWARD, 29 * dialog.px);           // out of where it says how many
    }
    function choose() {
      const it = list[cursor];
      if (cursor === 0) { leave(); return; }
      if (cursor === 1) { reveal('up'); return; }
      if (wrong().includes(it.title)) { Sound.tone(150, 110, 0.1); return; }
      if (it.title === real.title) { reveal('right'); return; }
      mind[name] = { wrong: [...wrong(), it.title] }; save();
      if (wrong().length >= CHANCES) reveal('wrong'); else { shake = 0.4; Sound.tone(200, 120, 0.3, 0.05); }
    }
    function move(by, fresh) {                       // past either end is the other end. holding the stick stops there first, until a fresh push
      const end = list.length - 1, edge = by < 0 ? 0 : end, to = cursor === edge ? (fresh ? end - edge : edge) : Math.max(0, Math.min(end, cursor + by));
      if (to !== cursor) Sound.tone(660, 660, 0.03, 0.02);
      cursor = to; top = Math.max(cursor - SHOW + 1, Math.min(cursor, top));
    }
    const scroll = to => { top = Math.max(0, Math.min(last, Math.round(to))); };

    function ask(g, x, y) {
      const no = wrong(), right = x + W;
      Font.draw(g, 'WHAT IRL GAME WERE YOU JUST THINKING OF?', x + W / 2, y + 23, INK, 1, 0.5);
      Font.draw(g, no.length ? 'NOT ' + plain(no[no.length - 1]) + '. ONE MORE GUESS.' : 'YOU HAVE TWO GUESSES.', x + W / 2 + (shake > 0 ? Math.round(Math.sin(shake * 60) * 3) : 0), y + 34, no.length ? RED : GRAY, 1, 0.5);
      r(g, '#ffffff', x + 6, y + LIST - 2, W - 12, SHOW * ROW + 3);
      for (let n = top; n < top + SHOW; n++) {
        const it = list[n], at = y + LIST + (n - top) * ROW, on = n === cursor, out = it.title && no.includes(it.title);
        if (on) r(g, BLUE, x + 6, at - 1, W - 17, ROW);
        else if (n === 1) r(g, '#d8d4e0', x + 6, at + ROW - 2, W - 17, 1);                       // the games start below here
        const text = it.say || plain(it.title), color = on ? '#ffffff' : out ? '#c0bcc8' : it.say ? BLUE : INK;
        Font.draw(g, text, x + 10, at + 2, color);
        if (it.title) { const more = it.year + ' ' + plain(it.platform); Font.draw(g, more, right - 14, at + 2, on ? '#c8d4ff' : out ? '#c0bcc8' : GRAY, 1, 1); }
        if (out) r(g, RED, x + 9, at + 4, Font.width(text) + 2, 1);
      }
      const tall = SHOW * ROW + 1, knob = Math.max(8, Math.round(tall * SHOW / list.length));
      r(g, '#d8d4e0', right - 10, y + LIST - 1, 3, tall); r(g, BLUE, right - 10, y + LIST - 1 + Math.round((tall - knob) * top / last), 3, knob);
      Font.draw(g, Input.touch ? 'DRAG TO LOOK, TAP TWICE TO CHOOSE' : Input.pair('up', 'down') + ', OR ' + Input.pair('left', 'right') + ' TO GO FASTER', x + W / 2, y + LIST + SHOW * ROW + 6, GRAY, 1, 0.5);
    }
    function answer(g, x, y, h) {
      const mid = x + W / 2, first = { right: 'YES! YOU WERE THINKING OF', wrong: 'NO, IT WAS', up: 'IT WAS' }[page] || 'THINKING OF', size = Font.width(plain(real.title), 2) < W - 16 ? 2 : 1;
      Font.draw(g, first, mid, y + 28, page === 'right' ? '#2f8a4a' : GRAY, 1, 0.5);
      Font.draw(g, plain(real.title), mid, y + 40, INK, size, 0.5);
      Font.draw(g, real.year + ' ' + plain(real.platform), mid, y + 55, GRAY, 1, 0.5);
      if (page === 'right') {
        const text = '+' + REWARD + ' PIXELS', left = Math.round(mid - Font.width(text, 2) / 2);
        Pixels.icon(g, left - 12, y + 70); Font.draw(g, text, left, y + 69, '#b06a10', 2);
      }
    }
    Sound.tone(420, 840, 0.12, 0.04);
    const dialog = {
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 8), h / 190) * 4) / 4),
      update(dt) {
        time += dt; shake = Math.max(0, shake - dt);
        if (Input.hit('cancel') || Input.hit('fire')) { leave(); return; }
        if (page !== 'ask') { if (Input.hit('action') && (page === 'known' || time > 0.6)) leave(); return; }
        if (Input.hit('action')) { choose(); return; }
        const way = Input.direction(), by = { up: -1, down: 1, left: 1 - SHOW, right: SHOW - 1 }[way];
        if (!by) { held = 0; return; }
        const before = held; held += dt;
        if (before === 0 || held > 0.35 && Math.floor(before / 0.05) !== Math.floor(held / 0.05)) move(by, before === 0);
      },
      idle(dt) { time += dt; },
      wheel(by) { if (page === 'ask') scroll(top + Math.sign(by) * 3); },
      pointer(type, x, y, id, buttons) {             // the first press on a row only goes there. the next one chooses it
        if (!box) return;
        if (type === 'move') { if (finger && Math.abs(y - finger.y) > 4) finger.drag = true; if (finger && finger.drag) scroll(finger.top + (finger.y - y) / ROW); return; }
        if (type === 'down') { if (buttons === 2 || x < box.x || x >= box.x + W || y < box.y || y >= box.y + box.h) leave(); else finger = { y, top, drag: false }; return; }
        const f = finger; finger = null;
        if (!f || f.drag) return;
        if (page !== 'ask') { if (page === 'known' || time > 0.6) leave(); return; }
        const n = Math.floor((y - box.y - LIST + 1) / ROW);
        if (n < 0 || n >= SHOW) return;
        if (cursor === top + n) choose(); else { cursor = top + n; Sound.tone(660, 660, 0.03, 0.02); }
      },
      draw(g, w, h) {
        const tall = page === 'ask' ? LIST + SHOW * ROW + 17 : page === 'right' ? 92 : 72, x = Math.floor((w - W) / 2), y = Math.floor((h - tall) / 2);
        box = { x, y, h: tall };
        r(g, 'rgba(6,6,18,.7)', 0, 0, w, h);
        r(g, INK, x - 2, y - 1, W + 4, tall + 2); r(g, INK, x - 1, y - 2, W + 2, tall + 4); r(g, PAPER, x, y, W, tall);
        Font.draw(g, game.title, x + W / 2, y + 8, BLUE, 2, 0.5);
        if (page === 'ask') ask(g, x, y); else answer(g, x, y, tall);
      },
    };
    Engine.push(dialog);
  }
  return { about: name => Games[name].title, open, known };
})();
