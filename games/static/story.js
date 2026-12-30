'use strict';
// The stories the game can open with, one for each of the cast (cast.js). Each is how someone's life with video games began.
//
//   Stories[id] = { title, year, begin() }    title: short, like the name of a book. year: when it starts, that of the first thing that happened in it. begin: goes to where it starts
//   Story.start(id, look) from the beginning. their saved game is gone, and everyone else's stays. look: the colors picked for them (characters.js)
//   Story.go(id)         carries on with theirs
//   Story.year(id)       the year it is in their saved game, or null if there isn't one
//   Story.night(then, later)    everything goes dark, and then it's the next day, or whatever later says. then: called before it gets light again. for years, see timeline.js
//   Story.card(title, lines)   a story has come to its end, or a chapter of it has. it goes on after a button. it never says the player's initials
// How each one meets GOAT: the arcade rat in the bedroom (places/home.js), the arcade savior upstairs from the arcade (places/loft.js), and GLN in the living room
// (stories/gln.js), and CKH there too (stories/ckh.js).
const bedroom = () => Places.bedroom.enter(4, 3, 1);
const Stories = {
  rat: { title: 'ARCADE RAT', year: 1982, begin: bedroom },
  kof: { title: 'ARCADE SAVIOR', year: 1982, begin: () => Places.loft.enter(4, 3, 1) },
  ckh: { title: 'PARENT BRINGS HOME USED RETRO CONSOLES', year: 1989, begin: () => AtHome.ckh.begin() },
  gln: { title: 'PARENT DIDN\'T KNOW GAMES SOLD SEPARATELY', year: 1986, begin: () => AtHome.gln.begin() },
};

const Story = (() => {
  function play(id, fresh, look = null) {
    Cabinet.drop(); Save.use(id, fresh);
    if (fresh) { Save.write('look', look); Mannequin.dress(); Today.begin(Stories[id].year); }
    Stories[id].begin();
  }
  function card(title, lines) {
    let time = 0;
    const done = () => { if (time > 1) { Engine.pop(); Sound.tone(500, 250, 0.1, 0.04); } }, W = 236, H = 40 + lines.length * 12 + 26;
    [392, 523, 659, 784].forEach((n, i) => Sound.tone(n, n, 0.3 + i * 0.25, 0.03, 'triangle'));
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 12), h / (H + 12)) * 4) / 4),
      update(dt) { time += dt; if (['action', 'fire', 'cancel'].some(Input.hit)) done(); },
      pointer(type) { if (type === 'down') done(); },
      draw(g, w, h) {
        const x = Math.floor((w - W) / 2), y = Math.floor((h - H) / 2), mid = x + W / 2, r = (c, a, b, n, m) => { g.fillStyle = c; g.fillRect(a, b, n, m); };
        r('rgba(6,6,18,.85)', 0, 0, w, h); r('#ffcf5a', x - 1, y - 1, W + 2, H + 2); r('#101018', x, y, W, H);
        Font.draw(g, title, mid, y + 16, '#ffcf5a', 1, 0.5); r('#5ff0e0', mid - 30, y + 27, 60, 1);
        lines.forEach((line, n) => { if (time > 0.4 + n * 0.5) Font.draw(g, line, mid, y + 38 + n * 12, '#f4f1e4', 1, 0.5); });
        if (time > 1) Font.draw(g, Input.touch ? 'TAP TO GO ON' : 'PRESS ' + Input.name('action') + ' TO GO ON', mid, y + H - 13, '#8a8698', 1, 0.5);
      },
    });
  }
  function night(then, later = 'THE NEXT DAY') {
    const DARK = 0.8, LONG = 3.4; let time = 0, done = false;
    [523, 440, 349, 262].forEach((n, i) => setTimeout(() => Sound.tone(n, n, 0.5, 0.03, 'triangle'), i * 260));
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / 220, h / 150) * 2) / 2),
      update(dt) {
        time += dt; if (time > DARK && ['action', 'fire', 'cancel'].some(Input.hit)) time = Math.max(time, LONG);
        if (time < LONG || done) return;
        done = true; [392, 523, 659].forEach((n, i) => Sound.tone(n, n, 0.2 + i * 0.15, 0.03, 'triangle')); Engine.pop(); Engine.tune(then);
      },
      pointer(type) { if (type === 'down' && time > DARK) time = LONG; },
      draw(g, w, h) {
        const r = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, x = w >> 1, y = (h >> 1) - 22;
        r(`rgba(8,8,28,${Math.min(1, time / DARK)})`, 0, 0, w, h);
        if (time < DARK) return;
        for (let i = 0; i < 40; i++) if ((i + Math.floor(time * 2)) % 9) r('#a8b0e8', i * i * 37 % w, i * i * 11 % 97 * h / 97 | 0, 1, 1);
        for (let j = -12; j <= 12; j++) { const k = Math.round(Math.sqrt(144 - j * j)), cut = Math.round(Math.sqrt(Math.max(0, 121 - (j + 3) ** 2))); r('#ffe8a8', x - k, y + j, k * 2, 1); if (cut) r('#08081c', x + 6 - cut, y + j, cut * 2, 1); }      // the moon
        if (time > 1.5) Font.draw(g, later, x, y + 28, '#f4f1e4', 2, 0.5);
      },
    });
  }
  return { card, night, start: (id, look) => play(id, true, look), go: id => play(id, false), year: id => (Save.has(id) ? Save.peek(id, 'history').year : null) };
})();
