'use strict';
// The settings, and the pause menu they can be reached from. The title screen has them too (title.js). They're the same for every saved game.
//   Settings.open()     which key does what (Input in engine.js), and the sound
//   Pause.open()        everything stops until it's closed. EXIT goes to the title, and games left waiting are given up first, so their scores count
// Two sets of keys are ready to pick, and any key can be set by itself: choose it, and then press the new one.
const Settings = (() => {
  const W = 226, H = 192, ROW = 16, TOP = 34, LIGHT = '#f4f1e4', GOLD = '#ffcf5a', GRAY = '#8a86a8', BLUE = '#35509a', RED = '#ff9a8a';
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, NAMES = ['up', 'left', 'down', 'right', 'action', 'fire'];
  const set = (...codes) => Object.fromEntries(NAMES.map((name, n) => [name, Input.make(codes[n])]));
  const READY = [set('ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyZ', 'KeyX'), set('KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyJ')];
  const which = () => READY.findIndex(keys => NAMES.every(name => keys[name].code === Input.keys[name].code));      // -1: their own

  // What was saved, if it still makes sense: six different keys
  const saved = Save.common('settings') || {}, was = saved.keys;
  const good = k => k && typeof k.code === 'string' && typeof k.name === 'string' && k.name && k.code !== 'Escape';
  if (was && NAMES.every(name => good(was[name])) && new Set(NAMES.map(name => was[name].code)).size === NAMES.length) Input.bind(Object.fromEntries(NAMES.map(name => [name, was[name]])));
  if (saved.sound === false) Sound.on = false;
  const save = () => Save.common('settings', { keys: Input.keys, sound: Sound.on });

  function open() {
    let cursor = 0, waiting = null, note = '', time = 0, corner = null;      // waiting: the one that's about to get a new key
    const leave = () => { Sound.tone(500, 250, 0.1, 0.04); Engine.pop(); };
    const swap = by => { Input.bind(READY[(which() + by + READY.length + (which() < 0 && by < 0 ? 1 : 0)) % READY.length]); note = ''; save(); Sound.tone(520, 700, 0.06, 0.03); };
    const sound = () => { Sound.on = !Sound.on; save(); Sound.tone(520, 1040, 0.12, 0.04); };
    function ask(name) {
      waiting = name; note = ''; Sound.tone(520, 1040, 0.12, 0.04);
      Input.catch((key, code) => {
        waiting = null;
        if (code === 'Escape') return;
        if (!key) { note = 'THAT KEY CAN\'T BE USED. TRY ANOTHER ONE.'; Sound.tone(200, 120, 0.2, 0.04); return; }
        const keys = { ...Input.keys }, other = NAMES.find(n => n !== name && keys[n].code === key.code);
        if (other) { keys[other] = keys[name]; note = key.name + ' WAS ' + rows.find(it => it.name === other).text + '. THEY TRADED PLACES.'; }
        keys[name] = key; Input.bind(keys); save(); Sound.tone(660, 990, 0.12, 0.04);
      });
    }
    const give = () => { if (waiting) { waiting = null; Input.catch(null); } };
    const key = (name, text, more) => ({ name, text, more, pick: () => ask(name) });
    const rows = [
      { text: 'KEYS', by: swap, value: () => ['ARROWS, Z, AND X', 'WASD, SPACE, AND J'][which()] || 'YOUR OWN' },
      key('up', 'UP'), key('left', 'LEFT'), key('down', 'DOWN'), key('right', 'RIGHT'), key('action', 'PRIMARY', 'TALK, OPEN, PLAY, CHOOSE'), key('fire', 'SECONDARY', 'THINK, OPEN YOUR BAG'),
      { text: 'SOUND', by: sound, value: () => (Sound.on ? 'ON' : 'OFF') }, { text: 'DONE', pick: leave },
    ];
    const choose = n => { const it = rows[n]; if (it.by) it.by(1); else it.pick(); };
    const on = n => { if (n !== cursor) { Sound.tone(660, 660, 0.03, 0.02); note = ''; } cursor = n; };
    Sound.tone(420, 840, 0.12, 0.04);
    Engine.push({
      still: true,
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 8), h / (H + 8)) * 4) / 4),
      update(dt) {
        time += dt;
        if (waiting) return;
        if (Input.hit('cancel') || Input.hit('fire')) { leave(); return; }
        const by = Input.hit('up') ? -1 : Input.hit('down') ? 1 : 0, way = Input.hit('left') ? -1 : Input.hit('right') ? 1 : 0;
        if (by) on((cursor + by + rows.length) % rows.length);
        else if (way && rows[cursor].by) rows[cursor].by(way);
        else if (Input.hit('action')) choose(cursor);
      },
      pointer(type, x, y) {
        if (type === 'up' || !corner) return;
        x -= corner[0]; y -= corner[1];
        const n = Math.floor((y - TOP + 5) / ROW), out = x < 0 || y < 0 || x >= W || y >= H;
        if (type === 'move') { if (!waiting && !out && rows[n]) on(n); return; }
        if (waiting) { give(); return; }
        if (out) { leave(); return; }
        if (!rows[n]) return;
        on(n); if (rows[n].by) rows[n].by(x < W / 2 + 10 ? -1 : 1); else choose(n);
      },
      draw(g, w, h) {
        const x = Math.floor((w - W) / 2), y = Math.floor((h - H) / 2), mid = x + W / 2;
        corner = [x, y];
        r(g, 'rgba(6,6,18,.8)', 0, 0, w, h); r(g, GOLD, x - 1, y - 1, W + 2, H + 2); r(g, '#14121e', x, y, W, H);
        Font.draw(g, 'SETTINGS', mid, y + 11, GOLD, 2, 0.5);
        rows.forEach((it, n) => {
          const top = y + TOP + n * ROW, here = n === cursor, ink = here ? '#ffffff' : '#b8b4d0', end = x + W - 14;
          if (here) r(g, BLUE, x + 6, top - 5, W - 12, ROW - 1);
          if (!it.name && !it.value) { Font.draw(g, it.text, mid, top, ink, 1, 0.5); return; }
          Font.draw(g, it.text, x + 14, top, ink);
          if (it.more) Font.draw(g, it.more, x + 62, top, here ? '#c8d4ff' : GRAY);
          if (it.value) {
            const text = it.value(), wide = Font.width(text);
            Font.draw(g, text, end - 9, top, ink, 1, 1);
            for (let i = 0; i < 4; i++) { r(g, ink, end - 18 - wide + i, top + 2 - i, 1, i * 2 + 1); r(g, ink, end - i, top + 2 - i, 1, i * 2 + 1); }
          } else if (waiting === it.name) { if (time % 0.6 < 0.4) Font.draw(g, 'PRESS A KEY', end, top, GOLD, 1, 1); } else {
            const text = Input.name(it.name), wide = Math.max(11, Font.width(text) + 6);
            r(g, '#8a86a0', end - wide, top - 3, wide, 12); r(g, LIGHT, end - wide, top - 3, wide, 10); Font.draw(g, text, end - wide / 2, top, '#101018', 1, 0.5);
          }
        });
        const help = waiting ? 'ESC TO KEEP THE OLD ONE' : note || (Input.touch ? 'TAP ONE TO CHANGE IT' : rows[cursor].by ? Input.pair('left', 'right') + ' TO CHANGE' : rows[cursor].name ? Input.name('action') + ' TO CHANGE' : Input.name('action') + ' WHEN DONE');
        Font.draw(g, help, mid, y + H - 13, note ? RED : GRAY, 1, 0.5);
      },
    });
  }
  return { open };
})();

const Pause = {
  open() {
    let cursor = 0, box = null;
    const rows = [{ text: 'GO ON', pick: () => Engine.pop() }, { text: 'SETTINGS', pick: () => Settings.open() }, { text: 'EXIT', pick: () => Engine.tune(() => { Cabinet.drop(); Title.open(); }) }];
    const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    Engine.push({
      still: true,
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / 180, h / 120))),
      update() {
        if (Input.hit('cancel') || Input.hit('fire')) { Engine.pop(); return; }
        if (Input.hit('up') || Input.hit('down')) { cursor = (cursor + (Input.hit('up') ? rows.length - 1 : 1)) % rows.length; Sound.tone(660, 660, 0.03, 0.02); }
        if (Input.hit('action')) rows[cursor].pick();
      },
      pointer(type, x, y) {                          // anywhere else is to go on
        if (type === 'up' || !box) return;
        const n = Math.floor((y - box.y) / 18), it = Math.abs(x - box.x) < 50 && rows[n];
        if (it) cursor = n;
        if (type === 'down') (it || rows[0]).pick();
      },
      draw(g, w, h) {
        const x = Math.floor(w / 2), y = Math.floor(h / 2) - 41;
        box = { x, y: y + 24 };
        r(g, 'rgba(8,8,20,.6)', 0, 0, w, h); Font.draw(g, 'PAUSED', x, y, '#f4f1e4', 3, 0.5);
        rows.forEach(({ text }, n) => { const top = y + 24 + n * 18, here = n === cursor; r(g, here ? '#35509a' : 'rgba(12,11,24,.8)', x - 50, top, 100, 16); Font.draw(g, text, x, top + 6, here ? '#ffffff' : '#b8b4d0', 1, 0.5); });
        Font.draw(g, Input.touch ? 'TAP ONE' : Input.pair('up', 'down') + ', THEN ' + Input.name('action'), x, y + 30 + rows.length * 18, '#b9b6c0', 1, 0.5);
      },
    });
  },
};
