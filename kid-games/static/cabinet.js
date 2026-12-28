'use strict';
// The close-up of an arcade cabinet, seen straight on over the dimmed room: a big screen and the controls.
//
// A mini game registers itself as
//   Games['its-name'] = { title, buttons: { fire, action }, start(crowd, keep) }   buttons are the words on the panel. start() returns
//   { update(dt, pad), draw(g), tap(x, y) }
// It can also have art, for its cabinet in the room (machine.js), and in art.closeup for here:
//   { edge, ink, sign(g, x, y, w, h), bezel(g, x, y, w, h), panel(g, x, y, w, h) }   ink is for words on the panel
// It tells the crowd about its big moments:
//   crowd.moment(power)   something to cheer about: around 0.35 is a small victory, 0.6 a medium one, 1 a large one
//   crowd.gather(on)      come and watch this! until it's over
//   crowd.groan(power)    oh no! for a loss. 0 to 1, how much of a shame it was
// Walking away only stops the clock: the game is kept as it was, and carries on when the player comes back. It's given up when they
// leave the arcade, see drop(). It's never saved.
// Its high scores are in scores.js. leave() is optional, called when it's given up. It can return something to say about the score.
// playing() is optional too: is there something to come back to?
// keep(id, page) gives the player a memento (inventory.js). It is theirs at once, and flies over to them when they leave the cabinet.
// It owns a 256 x 224 screen and knows nothing about the arcade around it.
// pad: { x, y } is the joystick, -1 to 1. action and fire are held buttons. hit.left/right/up/down/action/fire are true for one update.
const Games = {};

const Cabinet = (() => {
  // Every game gets the same cabinet. There is always room for the audience: BESIDE on each side, or OVER the top in a tall window
  const SW = 256, SH = 224, WIDE = 296, BESIDE = 42, OVER = 60;

  const kept = new Map();                            // name -> the game someone walked away from, or is playing
  function begin(name, crowd) {
    const it = { won: [], calling: false };
    const keep = (id, page) => { Inventory.add(id, page); if (!it.won.includes(id)) it.won.push(id); };
    it.run = Games[name].start({ ...crowd, gather(on) { it.calling = on; crowd.gather(on); } }, keep);
    kept.set(name, it);
    return it;
  }
  const waiting = name => { const it = kept.get(name); return !!it && !!it.run.playing && it.run.playing(); };
  // Give up every game. -> the news about their scores, if any
  function drop() {
    const news = [...kept.values()].map(it => it.run.leave && it.run.leave()).filter(Boolean).join(' ');
    kept.clear();
    return news;
  }
  addEventListener('pagehide', e => { if (!e.persisted) drop(); });      // closing the page counts too

  // crowd: those two, and watchers() for audience.js. left(ids): called on the way out, with any mementos won
  function open(name, crowd = { moment() { }, gather() { }, groan() { }, watchers: () => [] }, left = () => { }) {
    const it = kept.get(name) || begin(name, crowd), { run } = it, game = Games[name], art = game.art && game.art.closeup, audience = Audience(crowd.watchers), screen = makeCanvas(SW, SH), touches = new Map();
    const pad = { x: 0, y: 0, action: true, fire: true, hit: {} };   // the buttons start held, so the press that opened this doesn't count
    let spot = null, shown = 0, shell = null;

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
    if (it.calling) crowd.gather(true);              // everyone back, it's still on
    function leave() { crowd.gather(false); Sound.tone(300, 120, 0.12, 0.04); Engine.pop(); left(it.won.splice(0)); }

    function readPad() {
      let x = 0, y = 0, action = false, fire = false;
      const key = n => Input.held(n) || Input.hit(n);
      if (key('left')) x--; if (key('right')) x++; if (key('up')) y--; if (key('down')) y++;
      if (key('action')) action = true;
      if (key('fire')) fire = true;
      for (const t of touches.values()) {
        if (t.kind === 'action') { action = true; continue; }
        if (t.kind === 'fire') { fire = true; continue; }
        const dx = t.x - t.cx, dy = t.y - t.cy;
        if (Math.hypot(dx, dy) < 5) continue;
        if (Math.abs(dx) > Math.abs(dy) * 0.45) x = Math.sign(dx);
        if (Math.abs(dy) > Math.abs(dx) * 0.45) y = Math.sign(dy);
      }
      pad.hit = { left: x < 0 && pad.x >= 0, right: x > 0 && pad.x <= 0, up: y < 0 && pad.y >= 0, down: y > 0 && pad.y <= 0, action: action && !pad.action, fire: fire && !pad.fire };
      Object.assign(pad, { x, y, action, fire });
    }

    const scene = {
      pixel(w, h) { const k = Math.max(Math.min(w / (WIDE + BESIDE * 2), h / 280), Math.min(w / 272, h / (300 + OVER))); return Math.max(0.5, Math.floor(k * 4) / 4); },   // as big as fits, to a quarter pixel
      update(dt) {
        shown = Math.min(1, shown + dt * 5);
        if (Input.hit('cancel')) { leave(); return; }
        readPad();
        run.update(dt, pad);
        audience.update(dt);
      },
      pointer(type, x, y, id) {
        const s = spot;
        if (!s) return;
        if (type === 'move') { const t = touches.get(id); if (t) { t.x = x; t.y = y; } return; }
        if (type === 'up') { touches.delete(id); return; }
        if (x >= s.close.x - 4 && y <= s.close.y + s.close.s + 4) { leave(); return; }
        if (x >= s.sx && x < s.sx + SW && y >= s.sy && y < s.sy + SH) { if (run.tap) run.tap(x - s.sx, y - s.sy); return; }
        if (y < s.sy) return;
        if (x > s.W / 2) { touches.set(id, { kind: Math.hypot(x - s.fire.x, y - s.fire.y) < Math.hypot(x - s.action.x, y - s.action.y) ? 'fire' : 'action' }); return; }
        const near = Math.hypot(x - s.stick.x, y - s.stick.y) < 34;     // on the joystick it leans toward the finger. elsewhere it leans the way you drag
        touches.set(id, { kind: 'stick', x, y, cx: near ? s.stick.x : x, cy: near ? s.stick.y : y });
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
        run.draw(p);
        g.drawImage(screen, s.sx, s.sy);
        for (const [cx, dx] of [[s.sx, 1], [s.sx + SW - 1, -1]]) for (const [cy, dy] of [[s.sy, 1], [s.sy + SH - 1, -1]]) {   // rounded glass
          [4, 2, 1, 1].forEach((n, j) => r('#000', dx > 0 ? cx : cx - n + 1, cy + j * dy, n, 1));
        }
        const disc = (c, x, y, q) => { g.fillStyle = c; for (let j = -q; j <= q; j++) { const half = Math.round(Math.sqrt(q * q - j * j)); g.fillRect(x - half, y + j, half * 2 + 1, 1); } };
        const { stick } = s, tilt = Math.min(8, s.panel >> 3), bx = stick.x + pad.x * tilt, by = stick.y - 2 + pad.y * tilt;
        disc('#1d1b28', stick.x, stick.y, 13);
        for (let i = 0; i <= 8; i++) r('#b9b6c0', Math.round(stick.x + (bx - stick.x) * i / 8) - 1, Math.round(stick.y + (by - stick.y) * i / 8) - 1, 3, 3);
        disc('#8f2a3e', bx, by, 10); disc('#e0455a', bx - 1, by - 1, 8); disc('#ff9aa4', bx - 4, by - 4, 2);
        for (const [name, key, dark, light] of [['fire', 'X', '#8f2a3e', '#ff7a6a'], ['action', 'Z', '#b8862e', '#ffcf5a']]) {
          const { x, y } = s[name], up = pad[name] ? 0 : 3, word = (game.buttons || {})[name] || '';
          disc('#1d1b28', x, y, s.r); disc(dark, x, y, s.r - 2); disc(light, x, y - up, s.r - 3);
          if (Input.touch) Font.draw(g, word, x, y - up - 2, '#101018', 1, 0.5); else Font.draw(g, key, x + 1, y - up - 4, '#101018', 2, 0.5);
          if (!Input.touch && s.panel >= 64) Font.draw(g, word, x, y + s.r + 4, art ? art.ink : '#b9b6c0', 1, 0.5);
        }
        g.restore();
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
