'use strict';
// The close-up of an arcade cabinet, seen straight on over the dimmed room: a big screen and the controls.
//
// Every mini game waits to be loaded until someone plays it. Only its art.js is in index.html, with what the arcade needs to know:
//   Games['its-name'] = {
//     title, buttons: { fire, action, both },   the words on the panel. both: optional, what pressing the two at once is for
//     real,                               the title of the real game it's thinking of, from real-games.js
//     genre, popularity,                  one of the genres in popularity.js, and how popular it is over the years, see there too
//     parts: ['rules.js', ...],           the rest of its scripts, in order, from games/its-name/. the last one sets Games['its-name'].start
//     space,                              an object they put everything in. they declare no other global names, because they may run again
//     unfinished,                         optional: true while it's still being made, to tape WORK IN PROGRESS across its title. or how far down
//                                         the screen to tape it, if the usual 119 covers something. it needs playing(), below. delete it when done
//     ready(),                            optional: is everything unpacked? the screen shows static until then
//   }
// and its Scores.register(), and any Mementos it can give. When the player leaves the arcade or the studio, whatever the parts put in the space is
// taken out again, which gives back the memory. What art.js put there stays. See load() and drop().
// A game for a game machine at home also has its cartridge, see cartridges.js.
//   start(crowd, keep, pay, reward)   -> { update(dt, pad), draw(g), tap(x, y), point(x, y), drag(x, y), hover(x, y) }
//   tap      a finger on the screen, which has to do for everything
//   point    optional, the mouse was clicked there. left is then the action button, and right is fire. false: that click was nothing to press for
//   drag     optional, the mouse moved there with a button down. the third thing it gets is which one: 'action' or 'fire'
//   slide    optional, the mouse moved there after a click that was nothing to press for, with the button still down. or a finger did, after a tap
//   sliding  optional, for a game with slide: is there anything to drag right now? when there isn't, or in a game without slide, a finger that drags on the
//            screen is a joystick (stick.js), and a tap counts once it lets go
//   pan      optional, 2 fingers on the screen moved this far. it's called with 0, 0 when the second one comes down, which isn't a tap
//   lift     optional, a finger that was on the screen let go
//   hover    optional, the mouse moved there without it. never for a finger
// It can also have art, for its cabinet in the room (machine.js), in art.desk for a desk with a PC (desk.js), and in art.closeup for here:
//   { edge, ink, sign(g, x, y, w, h), bezel(g, x, y, w, h), panel(g, x, y, w, h) }   ink is for words on the panel
//   controls(g, s, pad, words), steer(dx, dy, s)   optional, for something other than a joystick and buttons. see desk.js
// It tells the crowd what's going on, in three ways, each with a power from 0 to 1:
//   crowd.victory(power)  something to cheer about: around 0.35 is a small one, 0.6 a medium one, 1 a large one
//   crowd.loss(power)     oh no! how much of a shame it was
//   crowd.tension(power)  how will this end? it lasts until it's told 0, and can be told a new power at any time. hands go up to mouths, farther the
//                         higher it is, and people come to see: only a few from nearby at 0.3, some from out in the street at 0.6, and everyone at 1
// The same game can be on more than one machine. Each has its own turn going.
// Walking away only stops the clock: the game is kept as it was, and carries on when the player comes back. It's given up when they
// leave the building, or take the cartridge out, see drop(). It's never saved.
// A cabinet takes a quarter per play, and a PC is free. The game calls pay(then) whenever a new play is about to begin, on either one, and begins it
// in then(). That's right away on a PC. On a cabinet the coin slot comes up first (coin-slot.js), and until a quarter has gone in the game stands
// still. It may never go in. Going on with a play after walking away is still the same one.
// over() is optional: true when the game wants to be walked away from, right now.
// Its high scores are in scores.js. leave() is optional, called when it's given up. It can return something to say about the score.
// playing() is optional too: is there something to come back to?
// keep(id, page) gives the player a memento (inventory.js). It is theirs at once, and flies over to them when they leave the cabinet.
// reward(what, n) gives them n pixels (thoughts.js) for getting somewhere in the game, the first time in each story. what: a name for how far that is, of
// the game's own. Call it whenever that happens. For everything a game saves about how far they've come, there should be one. They fly after a moment.
// reward(what, n, to) is for something that's counted, such as nights: they've come as far as to. It pays n for each one they hadn't reached before.
// It owns a 256 x 224 screen and knows nothing about the arcade around it.
// pad: { x, y } is the joystick, -1 to 1. most is 'x' or 'y', whichever a finger leans it more, or null with keys, for a game without diagonals. action and fire are held buttons. hit.left/right/up/down/action/fire are true for one update.
const Games = {};

const Cabinet = (() => {
  // Every game gets the same cabinet. There is always room for the audience: BESIDE on each side, or OVER the top in a tall window
  const SW = 256, SH = 224, WIDE = 296, BESIDE = 42, OVER = 60;

  // Caution tape, for the title of a game that isn't finished. It's painted flat, then hung on a slope a column at a time
  const TAPE = 27, SLOPE = 9, caution = makeCanvas(SW, TAPE);
  {
    const g = caution.getContext('2d'), r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    r('#f0c030', 0, 0, SW, TAPE); r('#ffe070', 0, 5, SW, 1); r('#c8961c', 0, TAPE - 6, SW, 1);
    for (let x = 0; x < SW; x++) for (let j = 0; j < 5; j++) if ((x + j) % 12 < 6) { r('#1c1c1a', x, j, 1, 1); r('#1c1c1a', x, TAPE - 5 + j, 1, 1); }
    Font.draw(g, 'WORK IN PROGRESS', SW / 2, 9, '#1c1c1a', 2, 0.5);
    for (const [x, k] of [[21, 1], [38, -1], [214, 1], [236, -1]]) for (let j = 0; j < TAPE; j++) { const i = x + k * (j >> 2); r('rgba(255,255,255,.45)', i, j, 1, 1); r('rgba(80,50,0,.35)', i + 1, j, 1, 1); }      // creases
  }
  function hangTape(g, y) {
    const drop = x => Math.round(y - (x - SW / 2) / SLOPE + Math.sin(x / SW * Math.PI) * 3);      // it sags a little
    g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < SW; x++) g.fillRect(x, drop(x) + 3, 1, TAPE);
    for (let x = 0; x < SW; x++) g.drawImage(caution, x, 0, 1, TAPE, x, drop(x), 1, TAPE);
  }

  const kept = new Map();                            // machine -> the game someone walked away from there, or is playing
  function begin(name, crowd, at, free, before) {
    const it = { won: [], tension: 0, slot: null, due: 0 }, game = Games[name];      // due: how long until the pixels they've earned fly
    const keep = (id, page) => { Inventory.add(id, page); if (!it.won.includes(id)) it.won.push(id); };
    const pay = then => { if (free) then(); else it.slot = Slot.open(then); };
    const reward = (what, n, to) => { const id = name + ' ' + what; if (to === undefined ? Pixels.reward(id, n) : Pixels.farther(id, to, n)) it.due = 1.2; };
    const start = () => game.start({ ...crowd, tension(power) { it.tension = power; crowd.tension(power); } }, keep, pay, reward);
    const go = () => (game.start && (!game.ready || game.ready()) ? start() : tuning(name, () => { if (kept.get(at) === it) it.run = start(); }));
    it.run = before && before(() => { if (kept.get(at) === it) it.run = go(); }) || go();
    kept.set(at, it);
    return it;
  }
  // ---- loading a game when it's first played ----
  function load(name) {                              // -> game.loading: 'busy', 'done', or 'failed'
    const game = Games[name]; let left = game.parts.length, lost = false;
    const settle = () => { if (!--left) game.loading = lost ? 'failed' : 'done'; };
    game.loading = 'busy'; game.stays = game.stays || Object.keys(game.space);
    for (const part of game.parts) {
      const s = document.createElement('script');
      s.src = 'games/' + name + '/' + part; s.async = false;                   // still run in order
      s.onload = () => { s.remove(); settle(); };
      s.onerror = () => { s.remove(); lost = true; settle(); };
      document.head.append(s);
    }
  }
  // What's on the screen until then: a channel that isn't there yet
  function tuning(name, done) {
    const game = Games[name], calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let since = 0;
    const begin = () => { since = 0; if (!game.loading || game.loading === 'failed') load(name); Sound.hiss(0.5, 0.03); };
    begin();
    return {
      update(dt, pad) {
        since += dt;
        if (game.loading === 'failed') { if (pad.hit.action && since > 0.5) begin(); }
        else if (game.loading === 'done' && since > 0.4 && (!game.ready || game.ready())) done();
      },
      tap() { if (game.loading === 'failed' && since > 0.5) begin(); },
      draw(g) {
        g.fillStyle = '#101018'; g.fillRect(0, 0, SW, SH);
        if (!calm) for (let y = 0; y < SH; y += 2) for (let x = 0; x < SW; x += 2) { const v = Math.random() * 190 | 0; if (v > 40) { g.fillStyle = `rgb(${v},${v},${v + 8})`; g.fillRect(x, y, 2, 2); } }
        const say = (text, y, size) => { const w = Font.width(text, size) + 12; g.fillStyle = '#101018'; g.fillRect(SW / 2 - w / 2, y - 5, w, size * 5 + 10); Font.draw(g, text, SW / 2, y, '#f4f1e4', size, 0.5); };
        if (game.loading === 'failed') { say('NO SIGNAL', 92, 3); say(Input.touch ? 'TAP TO TRY AGAIN' : 'PRESS ' + Input.name('action') + ' TO TRY AGAIN', 122, 1); }
        else if (since > 1.5 || calm) say('TUNING IN', 104, 2);
      },
    };
  }
  function unload(game) {                            // the scripts run again next time, from the browser's own copy
    if (game.loading !== 'done') return;
    for (const key of Object.keys(game.space)) if (!game.stays.includes(key)) delete game.space[key];
    delete game.start; game.loading = null;
  }

  const waiting = at => { const it = kept.get(at); return !!it && (it.slot ? it.slot.paid : !!it.run.playing && it.run.playing()); };
  // Give up every game, and let go of what they loaded. -> the news about their scores, if any. at: only the one on that machine, and it stays loaded
  function drop(at) {
    if (at) { const it = kept.get(at); kept.delete(at); const news = it && it.run.leave && it.run.leave() || ''; Pixels.land(); return news; }
    const news = [...kept.values()].map(it => it.run.leave && it.run.leave()).filter(Boolean).join(' ');
    kept.clear(); Pixels.land();                       // some only pay when they're given up
    Object.values(Games).forEach(unload);
    return news;
  }
  addEventListener('pagehide', e => { if (!e.persisted) drop(); });      // closing the page counts too

  // crowd: those three, and watchers() for audience.js. left(ids): called on the way out, with any mementos won
  // at: which machine this is, for when a game is on more than one. free: it takes no quarters. art: in place of the game's own art.closeup
  // before(then): optional, something to get through before a game that isn't waiting there, like a run of its own, or null, with its own words for the buttons. it calls then(). see contact.js
  function open(name, crowd = { victory() { }, loss() { }, tension() { }, watchers: () => [] }, left = () => { }, { at = name, art = (Games[name].art || {}).closeup, free = false, before } = {}) {
    const it = kept.get(at) || begin(name, crowd, at, free, before), game = Games[name], audience = Audience(crowd.watchers), screen = makeCanvas(SW, SH), touches = new Map(), float = Stick();
    const pad = { x: 0, y: 0, action: true, fire: true, hit: {} };   // the buttons start held, so the press that opened this doesn't count
    let spot = null, shown = 0, shell = null;
    let mouse = null, loose = false;                 // which of its buttons are down, once we know. loose: that was a click with nothing to press for
    const held = { action: false, fire: false }, clicked = { action: false, fire: false };      // clicked: since the last update, however quick it was

    function layout(W, H) {
      const wide = Math.min(W, WIDE), left = Math.floor((W - wide) / 2), over = left < BESIDE - 1 ? OVER : 0;
      const marquee = H - over >= 300 ? 24 : 0, panel = Math.min(120, Math.max(40, H - over - marquee - SH - 16)), tall = marquee + SH + 12 + panel;
      const top = Math.max(Math.floor((H - tall) / 2), Math.min(over, H - tall)), sx = Math.floor((W - SW) / 2), sy = top + marquee + 6;
      const py = sy + SH + 6, cy = py + Math.floor(panel / 2);
      return { W, H, marquee, panel, tall, wide, left, top, sx, sy, py, stick: { x: left + 64, y: cy }, r: Math.min(22, Math.floor(panel / 2) - 6), fire: { x: left + wide - 98, y: cy + (panel > 70 ? 8 : 0) }, action: { x: left + wide - 42, y: cy - (panel > 70 ? 8 : 0) }, close: { x: W - 24, y: 4, s: 20 } };
    }
    // Everything that never moves: the case, the sign and the panel. Painted once for each size.
    function paintShell(s) {
      const { W, H } = s, c = makeCanvas(W, H), g = c.getContext('2d'), r = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
      r('#0b0a14', s.left, s.top - 1, s.wide, H + 1);
      const edge = art ? art.edge : '#c23b4e';
      r(edge, s.left, s.top, 4, H); r(edge, s.left + s.wide - 4, s.top, 4, H);
      if (s.marquee && art) art.sign(g, s.left + 4, s.top, s.wide - 8, s.marquee - 2);
      else if (s.marquee) {
        r('#f0d98a', s.left + 4, s.top, s.wide - 8, s.marquee - 2); r('#fff3c4', s.left + 4, s.top + 3, s.wide - 8, 4);
        Font.draw(g, game.title, W / 2, s.top + 7, '#c23b4e', 2, 0.5);
      }
      if (art) art.bezel(g, s.left + 4, s.sy - 6, s.wide - 8, SH + 12); else r('#1d1b28', s.left + 4, s.sy - 6, s.wide - 8, SH + 12);
      r('#000', s.sx - 2, s.sy - 2, SW + 4, SH + 4);
      if (art) art.panel(g, s.left + 4, s.py, s.wide - 8, H - s.py);
      else { r('#34304e', s.left + 4, s.py, s.wide - 8, H); r('#4b466c', s.left + 4, s.py, s.wide - 8, 2); }
      return c;
    }
    if (it.tension) crowd.tension(it.tension);              // everyone back, it's still on
    function leave() { if (it.slot && !it.slot.paid) it.slot = null; if (it.due > 0) { it.due = 0; Pixels.land(); } crowd.tension(0); Sound.tone(300, 120, 0.12, 0.04); Engine.pop(); left(it.won.splice(0)); }

    const inside = (s, x, y) => x >= s.sx && x < s.sx + SW && y >= s.sy && y < s.sy + SH, drags = () => !!it.run.slide && (!it.run.sliding || it.run.sliding());      // drags: does dragging on the screen do something in the game right now?
    const onScreen = () => [...touches.values()].filter(t => t.kind === 'screen').length;      // how many fingers
    function readPad() {
      let x = 0, y = 0, most = null, action = false, fire = false;
      const key = n => Input.held(n) || Input.hit(n);
      if (key('left')) x--; if (key('right')) x++; if (key('up')) y--; if (key('down')) y++;
      if (key('action')) action = true;
      if (key('fire')) fire = true;
      if (held.action || clicked.action) action = true;
      if (held.fire || clicked.fire) fire = true;
      clicked.action = clicked.fire = false;
      for (const t of touches.values()) {
        if (t.kind === 'action') { action = true; continue; }
        if (t.kind === 'fire') { fire = true; continue; }
        if (t.kind === 'screen') continue;
        if (t.kind === 'float') { if (float.way) { [x, y] = float.way; ({ most } = float); } continue; }
        const dx = t.x - t.cx, dy = t.y - t.cy;
        if (t.near && art && art.steer) { [x, y] = art.steer(dx, dy, spot); continue; }
        if (Math.hypot(dx, dy) < 5) continue;
        most = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
        if (Math.abs(dx) > Math.abs(dy) * 0.45) x = Math.sign(dx);
        if (Math.abs(dy) > Math.abs(dx) * 0.45) y = Math.sign(dy);
      }
      pad.hit = { left: x < 0 && pad.x >= 0, right: x > 0 && pad.x <= 0, up: y < 0 && pad.y >= 0, down: y > 0 && pad.y <= 0, action: action && !pad.action, fire: fire && !pad.fire };
      Object.assign(pad, { x, y, most, action, fire });
    }

    // The left mouse button is 'action' on the screen, and the right one is 'fire' anywhere. -> whether that's all there is to it. If not, it's a click on the panel
    function click(type, x, y, buttons) {
      const s = spot, fresh = mouse === null && type !== 'down' ? 0 : buttons & ~mouse, inside = x >= s.sx && x < s.sx + SW && y >= s.sy && y < s.sy + SH;
      mouse = buttons;
      if (!(buttons & 1)) held.action = false;
      if (!(buttons & 2)) held.fire = false;
      if (!buttons) loose = false;
      const press = name => { if (!inside || it.slot || !it.run.point || it.run.point(x - s.sx, y - s.sy) !== false) held[name] = clicked[name] = true; else loose = true; };
      if (fresh & 2) press('fire'); else if (fresh & 1 && inside) press('action');
      else if (type === 'move' && loose) { if (!it.slot && it.run.slide) it.run.slide(x - s.sx, y - s.sy); }
      else if (type === 'move' && (held.action || held.fire) && !it.slot && it.run.drag) it.run.drag(x - s.sx, y - s.sy, held.action ? 'action' : 'fire');
      else if (type === 'move' && !held.action && inside && !it.slot && it.run.hover) it.run.hover(x - s.sx, y - s.sy);
      return type === 'down' && (inside || !(fresh & 1));
    }

    // A small coin slot with how many quarters you have. It's right on top of the room's own meter, in the corner (Quarters.draw)
    function purse(r, g) {
      const x = 5, y = 4, none = !Quarters.count(), w = Math.max(38, Font.width('' + Quarters.count()) + 30);
      r('#101018', x, y, w, 20); r('#8a8698', x + 1, y + 1, w - 2, 18); r('#3a3648', x + 2, y + 2, w - 4, 16);
      r('#101018', x + 5, y + 4, 4, 12); r('#c03a2a', x + 6, y + 5, 2, 10);
      Quarters.coin(g, x + 13, y + 7); Font.draw(g, '' + Quarters.count(), x + 23, y + 8, none ? '#ff7a6a' : '#f4f1e4');
    }

    // A faint line joining the two buttons, like on a diagram, with what they do together. Without room for it below them, it runs between their words
    function joined(r, g, s, words, color) {
      const worded = !Input.touch && s.panel >= 64, under = worded ? 12 : 2, { fire, action } = s, half = Math.ceil(Font.width(words.both) / 2) + 3;
      let a = fire.x, b = action.x, y = fire.y + s.r + under + 2; const row = y + 3 > s.H;
      if (row) { y = fire.y + s.r + 6; a += Math.ceil(Font.width(words.fire) / 2) + 3; if (action.y === fire.y) b -= Math.ceil(Font.width(words.action) / 2) + 3; }
      const mid = Math.round((a + b) / 2), from = action.y + s.r + under;
      g.globalAlpha = 0.45; r(color, a, y, mid - half - a, 1); r(color, mid + half, y, b - mid - half + 1, 1);
      if (!row) r(color, a, y - 2, 1, 2); if (from < y) r(color, b, from, 1, y - from);
      g.globalAlpha = 0.75; Font.draw(g, words.both, mid, y - 2, color, 1, 0.5); g.globalAlpha = 1;
    }

    const scene = {
      pixel(w, h) { const k = Math.max(Math.min(w / (WIDE + BESIDE * 2), h / 280), Math.min(w / 272, h / (300 + OVER))); return Math.max(0.5, Math.floor(k * 4) / 4); },   // as big as fits, to a quarter pixel
      update(dt) {
        shown = Math.min(1, shown + dt * 5);
        if (Input.hit('cancel')) { leave(); return; }
        readPad();
        if (it.slot) {
          const { slot } = it;
          if (pad.hit.action || pad.hit.fire) Slot.press(slot);
          Slot.update(slot, dt);
          if (slot.done) { it.slot = null; if (slot.paid) slot.then(); }
        } else { it.run.update(dt, pad); if (it.run.over && it.run.over()) { leave(); return; } }
        audience.update(dt);
        if (it.due > 0 && (it.due -= dt) <= 0) Pixels.shower();
      },
      pointer(type, x, y, id, buttons) {
        const s = spot;
        if (!s) return;
        const out = x >= s.close.x - 4 && y <= s.close.y + s.close.s + 4;
        if (buttons !== undefined && !(type === 'down' && out) && click(type, x, y, buttons)) return;
        if (type === 'move') { const t = touches.get(id); float.move(id, x, y); if (t && t.kind === 'screen' && !it.slot) { const n = onScreen(); if (n > 1 && it.run.pan) it.run.pan((x - t.x) / n, (y - t.y) / n); else if (it.run.slide) it.run.slide(x - s.sx, y - s.sy); } if (t) { t.x = x; t.y = y; } return; }
        if (type === 'up') {
          const t = touches.get(id), tap = float.up(id); touches.delete(id); if (tap && inside(s, ...tap) && !it.slot && it.run.tap) it.run.tap(tap[0] - s.sx, tap[1] - s.sy);
          if (t && t.kind === 'screen' && !it.slot && it.run.lift) it.run.lift(); return;
        }
        if (out) { leave(); return; }
        const floating = () => { touches.set(id, { kind: 'float' }); float.down(id, x, y, scene.px); }, spare = !float.on && ![...touches.values()].some(t => t.kind === 'stick');      // one joystick at a time
        if (inside(s, x, y)) { if (it.slot) Slot.press(it.slot); else if (spare && !drags()) floating(); else if (it.run.tap) { touches.set(id, { kind: 'screen', x, y }); if (onScreen() > 1 && it.run.pan) it.run.pan(0, 0); else it.run.tap(x - s.sx, y - s.sy); } return; }
        if (y < s.sy) { if (spare && buttons === undefined) floating(); return; }
        if (x > s.W / 2) { touches.set(id, { kind: Math.hypot(x - s.fire.x, y - s.fire.y) < Math.hypot(x - s.action.x, y - s.action.y) ? 'fire' : 'action' }); return; }
        const near = Math.hypot(x - s.stick.x, y - s.stick.y) < (art && art.steer ? 42 : 34);     // on the joystick it leans toward the finger. anywhere else, another one appears
        if (near) touches.set(id, { kind: 'stick', near, x, y, cx: s.stick.x, cy: s.stick.y }); else if (spare) floating();
      },
      draw(g, W, H) {
        const s = spot = layout(W, H), r = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
        r(`rgba(6,6,18,${0.8 * shown})`, 0, 0, W, H);
        g.save(); g.translate(0, Math.round((1 - shown) ** 2 * H * 0.5));
        audience.draw(g, s);
        if (!shell || shell.width !== W || shell.height !== H) shell = paintShell(s);
        g.drawImage(shell, 0, 0);
        const p = screen.getContext('2d');
        p.imageSmoothingEnabled = false;
        it.run.draw(p);
        if (game.unfinished && it.run.playing && !it.run.playing()) hangTape(p, game.unfinished === true ? 119 : game.unfinished);
        if (it.slot) Slot.draw(p, it.slot, art ? art.edge : '#c23b4e');
        g.drawImage(screen, s.sx, s.sy);
        for (const [cx, dx] of [[s.sx, 1], [s.sx + SW - 1, -1]]) for (const [cy, dy] of [[s.sy, 1], [s.sy + SH - 1, -1]]) {   // rounded glass
          [4, 2, 1, 1].forEach((n, j) => r('#000', dx > 0 ? cx : cx - n + 1, cy + j * dy, n, 1));
        }
        const disc = (c, x, y, q) => { g.fillStyle = c; for (let j = -q; j <= q; j++) { const half = Math.round(Math.sqrt(q * q - j * j)); g.fillRect(x - half, y + j, half * 2 + 1, 1); } };
        if (art && art.controls) art.controls(g, s, pad, it.run.words || game.buttons || {});
        else {
          const { stick } = s, tilt = Math.min(8, s.panel >> 3), bx = stick.x + pad.x * tilt, by = stick.y - 2 + pad.y * tilt;
          disc('#1d1b28', stick.x, stick.y, 13);
          for (let i = 0; i <= 8; i++) r('#b9b6c0', Math.round(stick.x + (bx - stick.x) * i / 8) - 1, Math.round(stick.y + (by - stick.y) * i / 8) - 1, 3, 3);
          disc('#8f2a3e', bx, by, 10); disc('#e0455a', bx - 1, by - 1, 8); disc('#ff9aa4', bx - 4, by - 4, 2);
          for (const [name, dark, light] of [['fire', '#8f2a3e', '#ff7a6a'], ['action', '#b8862e', '#ffcf5a']]) {
            const { x, y } = s[name], up = pad[name] ? 0 : 3, word = (game.buttons || {})[name] || '', key = Input.name(name), big = Font.fit(key, s.r * 2 - 10);
            disc('#1d1b28', x, y, s.r); disc(dark, x, y, s.r - 2); disc(light, x, y - up, s.r - 3);
            if (Input.touch) Font.draw(g, word, x, y - up - 2, '#101018', 1, 0.5); else Font.draw(g, key, x + (big > 1 ? 1 : 0), y - up - (big > 1 ? 4 : 2), '#101018', big, 0.5);
            if (!Input.touch && s.panel >= 64) Font.draw(g, word, x, y + s.r + 4, art ? art.ink : '#b9b6c0', 1, 0.5);
          }
          if ((game.buttons || {}).both) joined(r, g, s, game.buttons, art ? art.ink : '#b9b6c0');
        }
        g.restore();
        if (!free) purse(r, g);
        float.draw(g);
        const c = s.close;
        r('#f4f1e4', c.x, c.y, c.s, c.s); r('#101018', c.x + 1, c.y + 1, c.s - 2, c.s - 2);
        for (let i = 0; i < 8; i++) { r('#f4f1e4', c.x + 6 + i, c.y + 6 + i, 2, 1); r('#f4f1e4', c.x + 13 - i, c.y + 6 + i, 2, 1); }
        if (!Input.touch && W > 420) Font.draw(g, 'ESC', c.x - 5, c.y + 8, '#f4f1e4', 1, 1);
      },
    };
    Sound.tone(200, 700, 0.15, 0.04);
    Engine.push(scene);
  }
  return { open, waiting, drop };
})();
