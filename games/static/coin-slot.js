'use strict';
// The coin slot of a cabinet, close up in the middle of its 256 x 224 screen, for cabinet.js. Either button puts a quarter in.
//   Slot.open(then)          -> a slot: { then, paid, done }. paid: the quarter is yours no more. done: it's all the way in, or there was none to put in
//   Slot.press(slot)         either button, or a tap
//   Slot.update(slot, dt)
//   Slot.draw(g, slot, edge) edge: the color of the cabinet
const Slot = (() => {
  const W = 256, H = 224, R = 24, X = 128, Y = 96, RISE = 0.35, TURN = 0.6, IN = 0.95, END = 1.3;      // R: of the quarter. X, Y: the middle of the slot. the rest is when each part ends
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const half = (j, q) => Math.round(Math.sqrt(Math.max(0, q * q - j * j))), disc = (g, c, x, y, q) => { for (let j = -q; j <= q; j++) r(g, c, x - half(j, q), y + j, half(j, q) * 2 + 1, 1); };

  const face = makeCanvas(R * 2 + 1, R * 2 + 1);     // whose head is that? someone wooden, by the look of it
  {
    const g = face.getContext('2d');
    disc(g, '#4a5064', R, R, R); disc(g, '#e8ecf4', R, R, R - 1); disc(g, '#9aa2b4', R, R, R - 3); disc(g, '#c4cad8', R, R, R - 4);
    for (let j = -11; j <= 9; j++) { const k = Math.round(Math.sqrt(1 - (j / 12) ** 2) * 8); r(g, '#8a92a6', R - k, R - 2 + j, k * 2 + 2, 1); r(g, '#e8ecf4', R - k - 1, R - 2 + j, k * 2, 1); r(g, '#d4dae6', R - k + 2, R - 2 + j, k * 2 - 3, 1); }
    r(g, '#d4dae6', R - 4, R + 7, 8, 6); r(g, '#8a92a6', R + 4, R + 7, 1, 6); r(g, '#d4dae6', R - 9, R + 13, 18, 4); r(g, '#8a92a6', R - 9, R + 16, 18, 1);
    Font.draw(g, '25', R + 12, R - 4, '#6a7288');
  }

  const open = then => ({ then, paid: false, done: false, t: 0, time: 0, broke: !Quarters.count() });
  function press(slot) {
    if (slot.paid || slot.done || slot.time < 0.15) return;
    if (slot.broke) { slot.done = true; Sound.tone(300, 150, 0.12, 0.04); return; }
    slot.paid = Quarters.spend();
  }
  function update(slot, dt) {
    const before = slot.t;
    slot.time += dt;
    if (!slot.paid || slot.done) return;
    slot.t += dt;
    const passed = at => before < at && slot.t >= at;
    if (passed(TURN)) Sound.tone(1100, 900, 0.05, 0.03);
    if (passed(IN)) { Sound.tone(2100, 1700, 0.07, 0.05); Sound.tone(700, 500, 0.22, 0.04); }
    if (slot.t >= END) slot.done = true;
  }

  function draw(g, slot, edge) {
    const { t, time, paid, broke } = slot, left = X - 58, top = Y - 60, w = 116, h = 156, lit = paid && t >= IN;
    r(g, 'rgba(6,6,18,.72)', 0, 0, W, H);
    const up = Math.round((1 - Math.min(1, time / 0.15)) ** 2 * 40);
    g.save(); g.translate(0, up);
    r(g, '#101018', left - 3, top - 3, w + 6, h + 6); r(g, edge, left - 2, top - 2, w + 4, h + 4);
    r(g, '#8a90a0', left, top, w, h); r(g, '#c4cad6', left, top, w, 2); r(g, '#c4cad6', left, top, 2, h); r(g, '#5a6074', left, top + h - 2, w, 2); r(g, '#5a6074', left + w - 2, top, 2, h);
    for (let j = 5; j < h - 4; j += 3) r(g, j % 2 ? '#949aaa' : '#848a9a', left + 3, top + j, w - 6, 1);      // brushed steel
    for (const [x, y] of [[left + 8, top + 8], [left + w - 9, top + 8], [left + 8, top + h - 9], [left + w - 9, top + h - 9]]) { disc(g, '#4a5064', x, y, 3); disc(g, '#c4cad6', x, y, 2); r(g, '#4a5064', x - 2, y, 5, 1); }
    r(g, '#23232e', X - 17, Y - 36, 35, 73); r(g, '#3a3a48', X - 16, Y - 35, 33, 71); r(g, '#5a5a6a', X - 16, Y - 35, 33, 1);                       // around the slot, lit from behind
    const glow = lit ? '#48e060' : broke ? '#6a2a24' : time % 0.8 < 0.5 ? '#ff5a3a' : '#c03a2a';
    r(g, glow, X - 9, Y - 31, 19, 63); r(g, 'rgba(255,255,255,.25)', X - 9, Y - 31, 19, 2);
    r(g, '#e8ecf4', X - 5, Y - 28, 11, 57); r(g, '#5a6074', X - 4, Y - 27, 10, 56); r(g, '#08080e', X - 3, Y - 26, 7, 53);

    if (paid && t < IN) {
      const rise = Math.min(1, t / RISE), turn = Math.min(1, Math.max(0, (t - RISE) / (TURN - RISE))), deep = Math.max(0, (t - TURN) / (IN - TURN)), y = Y + (1 - rise) ** 2 * 130;
      if (turn < 1) {                                // it comes up from below, and turns edge on
        const wide = Math.max(5, Math.round((R * 2 + 1) * Math.cos(turn * Math.PI / 2)));
        for (let j = -R; j <= R; j++) { const k = Math.round(half(j, R) * wide / (R * 2 + 1)); r(g, 'rgba(10,10,30,.3)', X - k + 3, y + j + 4, k * 2 + 1, 1); }
        for (let j = -R; j <= R; j++) { const k = Math.max(2, Math.round(half(j, R) * wide / (R * 2 + 1))); if (turn > 0.2) r(g, '#6a7288', X - k, y + j, k * 2 + 3, 1); }
        g.imageSmoothingEnabled = false; g.drawImage(face, Math.round(X - wide / 2), Math.round(y) - R, wide, R * 2 + 1);
      } else {                                       // then in it goes, and less of it is left to see
        const k = half(deep * R, R);
        r(g, '#4a5064', X - 2, Y - k, 5, k * 2 + 1); r(g, '#e8ecf4', X - 1, Y - k + 1, 2, k * 2 - 1); for (let j = -k + 2; j < k; j += 2) r(g, '#9aa2b4', X + 1, Y + j, 1, 1);
      }
    }
    const say = (text, y, color, size = 1) => Font.draw(g, text, X, top + y, color, size, 0.5);
    r(g, '#23232e', left + 8, top + 104, w - 16, 42);
    if (broke) { say('NO QUARTERS', 109, '#ff7a6a'); say(Quarters.lying().length ? 'MAYBE SOMEONE' : 'THE PCS DO NOT', 122, '#f4f1e4'); say(Quarters.lying().length ? 'DROPPED ONE.' : 'NEED ANY.', 132, '#f4f1e4'); }
    else if (paid) { if (lit) say('THANK YOU', 120, '#48e060', 2); }
    else {
      say('1 QUARTER', 109, '#ffcf5a'); say('TO PLAY', 118, '#ffcf5a');
      if (time % 1 < 0.7) say(Input.touch ? 'TAP TO INSERT' : 'PRESS ' + Input.name('action'), 133, '#f4f1e4');
    }
    g.restore();
  }
  return { open, press, update, draw };
})();
