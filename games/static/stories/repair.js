'use strict';
// Taking a broken ALLIN 01 apart on a newspaper, with Dad: the screws come out, the dust goes, and the screws go back. Nothing in there looks broken, and nothing
// that's done to it should make a difference. Then it works.
//   Repair.open(done)      done() is called once it works. walking away from it before then starts over next time
const Repair = (() => {
  const W = 244, H = 186, X = 38, Y = 50, MW = 168, MH = 96;             // the page, and the machine on it, from above
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, INK = '#101018', PAPER = '#f4f1e4', GOLD = '#ffcf5a';
  const disc = (g, c, x, y, q) => { for (let j = -q; j <= q; j++) { const k = Math.round(Math.sqrt(q * q - j * j)); r(g, c, x - k, y + j, k * 2 + 1, 1); } };
  const SCREWS = [[X + 10, Y + 10], [X + MW - 11, Y + 10], [X + MW - 11, Y + MH - 11], [X + 10, Y + MH - 11]], DUST = [[X + 34, Y + 26], [X + 78, Y + 20], [X + 130, Y + 30], [X + 52, Y + 62], [X + 100, Y + 58], [X + 142, Y + 72]];
  const STEPS = {
    out: { spots: SCREWS, verb: 'UNSCREW', dad: 'YOU DO THE SCREWS. I\'LL HOLD THE FLASHLIGHT.' },
    clean: { spots: DUST, verb: 'CLEAN', dad: 'I DON\'T SEE ANYTHING BROKEN. LET\'S JUST CLEAN IT.' },
    back: { spots: SCREWS, verb: 'SCREW IN', dad: 'NOW THE SAME THING, BACKWARD.' },
    extra: { dad: 'THAT ONE? THAT ONE WAS EXTRA.', verb: 'TURN IT ON' },
    works: { verb: 'PLAY IT!' },
  };
  function open(done) {
    let step = 'out', did = [], cursor = 0, busy = null, since = 0, time = 0, corner = null;      // did: which spots of this step are done. busy: how long the one at the cursor has been going
    const spots = () => STEPS[step].spots || [], left = () => spots().map((s, n) => n).filter(n => !did.includes(n));
    const to = next => { step = next; did = []; cursor = 0; since = 0; };
    const leave = () => { Sound.tone(300, 150, 0.1, 0.04); Engine.pop(); };
    function act() {
      if (busy !== null || since < 0.3) return;
      if (step === 'extra') { to('works'); [523, 659, 784, 1047].forEach((n, i) => Sound.tone(n, n, 0.2 + i * 0.12, 0.04)); }
      else if (step === 'works') { if (since > 1) { Engine.pop(); done(); } }
      else { busy = 0; if (step === 'clean') Sound.hiss(0.3, 0.03); else Sound.tone(step === 'out' ? 500 : 300, step === 'out' ? 700 : 200, 0.3, 0.03, 'triangle'); }
    }
    function go(d) {                                 // to the nearest one that way
      const [cx, cy] = spots()[cursor], dx = [1, 0, -1, 0][d], dy = [0, 1, 0, -1][d];
      const best = left().filter(n => n !== cursor).map(n => { const a = spots()[n][0] - cx, b = spots()[n][1] - cy, along = a * dx + b * dy, off = Math.abs(a * dy) + Math.abs(b * dx); return { n, along, cost: along + off * 2 }; }).filter(o => o.along > 4).sort((a, b) => a.cost - b.cost)[0];
      if (best) { cursor = best.n; Sound.tone(660, 660, 0.03, 0.02); }
    }
    Sound.tone(250, 500, 0.1, 0.04);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 8), h / (H + 8)) * 4) / 4),
      update(dt) {
        since += dt; time += dt;
        if (Input.hit('cancel')) { leave(); return; }
        if (busy !== null) {
          busy += dt; if (busy < 0.45) return;
          busy = null; did.push(cursor); Sound.tone(900, 800, 0.04, 0.03);
          if (left().length) cursor = left().sort((a, b) => { const far = n => Math.hypot(spots()[n][0] - spots()[cursor][0], spots()[n][1] - spots()[cursor][1]); return far(a) - far(b); })[0];
          else to({ out: 'clean', clean: 'back', back: 'extra' }[step]);
          return;
        }
        if (Input.hit('action') || Input.hit('fire')) { act(); return; }
        if (spots().length) ['right', 'down', 'left', 'up'].forEach((name, d) => { if (Input.hit(name)) go(d); });
      },
      pointer(type, x, y) {
        if (type !== 'down' || !corner || busy !== null) return;
        x -= corner[0]; y -= corner[1];
        if (x < 0 || y < 0 || x >= W || y >= H) { leave(); return; }
        const n = left().find(n => Math.hypot(spots()[n][0] - x, spots()[n][1] - y) < 16);
        if (n !== undefined) { cursor = n; act(); } else if (!spots().length || y > H - 26) act();
      },
      draw(g, gw, gh) {
        const x = Math.floor((gw - W) / 2), y = Math.floor((gh - H) / 2), { dad, verb } = STEPS[step], shut = step !== 'clean', works = step === 'works'; corner = [x, y];
        r(g, 'rgba(6,6,18,.8)', 0, 0, gw, gh);
        g.save(); g.translate(x, y);
        r(g, INK, -2, -2, W + 4, H + 4); r(g, '#a84a44', 0, 0, W, H);                       // the rug, and a newspaper to work on
        r(g, '#e4e0d0', 14, 34, W - 28, 126); for (let j = 40; j < 156; j += 5) for (const a of [20, 74, 128, 182]) r(g, '#c4c0b0', a, j, 42 - j * 7 % 11, 1); r(g, '#8a8678', 20, 36, 92, 3);
        // the machine, with its lid on or off
        r(g, 'rgba(0,0,0,.25)', X + 4, Y + 4, MW, MH); r(g, INK, X - 1, Y - 1, MW + 2, MH + 2);
        if (shut) {
          r(g, '#dcd8d0', X, Y, MW, MH); r(g, '#f0ece4', X, Y, MW, 2); r(g, '#a8a49e', X, Y + MH - 14, MW, 14); r(g, '#5a5860', X, Y + MH - 6, MW, 6);
          for (let i = 0; i < 10; i++) r(g, '#a8a49e', X + 104 + i * 5, Y + 24, 2, 40); Font.draw(g, 'ALLIN 01', X + 26, Y + 42, '#c03a2a');
          r(g, works ? '#ff4a34' : '#5a1a14', X + 26, Y + MH - 5, 5, 3); if (works) r(g, 'rgba(255,74,52,.35)', X + 23, Y + MH - 8, 11, 9);
        } else {
          r(g, '#5a5860', X, Y, MW, MH); r(g, '#2f6a44', X + 6, Y + 6, MW - 12, MH - 12); for (let i = 0; i < 12; i++) r(g, '#58a070', X + 12 + i * 12, Y + 12 + i % 3 * 5, 1, 64 - i % 4 * 9);
          r(g, '#23222a', X + 48, Y + 32, 40, 18); r(g, '#23222a', X + 100, Y + 40, 34, 12); r(g, '#8a868c', X + 18, Y + 74, 70, 10); for (let i = 0; i < 16; i++) r(g, '#c8a83c', X + 21 + i * 4, Y + 76, 2, 6);
          for (let i = 0; i < 8; i++) { r(g, '#b8b4bc', X + 50 + i * 5, Y + 30, 2, 2); r(g, '#b8b4bc', X + 50 + i * 5, Y + 50, 2, 2); } for (const [a, b] of [[24, 40], [32, 48], [140, 22]]) { disc(g, '#3a5ac0', X + a, Y + b, 4); disc(g, '#8aa4e8', X + a, Y + b, 2); }
          DUST.forEach(([a, b], n) => {              // the dust under the cloth goes away as it's wiped
            if (did.includes(n)) return; const k = n === cursor && busy !== null ? 1 - busy / 0.45 : 1;
            for (let i = 0; i < 30 * k; i++) { const way = i * 2.4 + n, far = Math.sqrt(i / 30) * 11; r(g, i % 3 ? '#a8a298' : '#c8c2b4', a + Math.cos(way) * far - 1, b + Math.sin(way) * far * 0.7, 4, 2); }
          });
        }
        const inside = n => (step === 'out' ? !did.includes(n) : step === 'back' ? did.includes(n) : shut);
        if (shut) SCREWS.forEach(([a, b], n) => {
          const turning = n === cursor && busy !== null && spots().length; disc(g, '#5a5860', a, b, 5);
          if (inside(n) || turning) { disc(g, '#c4c8d4', a, b, 4); const q = turning ? Math.floor(busy * 12) % 2 : n % 2; if (q) r(g, INK, a - 3, b, 7, 1); else r(g, INK, a, b - 3, 1, 7); } else disc(g, '#101018', a, b, 3);
        });
        // the screws that are out, in a row on the paper. there were four
        const loose = step === 'out' ? did.length : step === 'clean' ? 4 : step === 'back' ? 5 - did.length : 1;
        for (let n = 0; n < loose; n++) { disc(g, '#5a5860', 24 + n * 11, 153, 4); disc(g, '#c4c8d4', 24 + n * 11, 152, 3); r(g, INK, 22 + n * 11, 152, 5, 1); }
        if (spots().length) {                        // whoever's hand this is
          const [a, b] = spots()[cursor], bob = busy === null ? Math.round(Math.sin(time * 5)) : 0;
          if (step === 'clean') { const k = busy === null ? 0 : Math.round(Math.sin(busy * 30) * 6); r(g, INK, a - 9 + k, b - 17 + bob, 20, 13); r(g, '#f0d070', a - 8 + k, b - 16 + bob, 18, 11); r(g, '#fff0b0', a - 8 + k, b - 16 + bob, 18, 2); }
          else { for (let i = 0; i < 16; i++) r(g, '#c4c8d4', a + (i >> 1), b - 4 - i + bob, 2, 1); r(g, INK, a + 6, b - 34 + bob, 9, 16); r(g, '#d8483c', a + 7, b - 33 + bob, 7, 14); r(g, '#ff9a8a', a + 8, b - 33 + bob, 2, 14); }
          r(g, GOLD, a - 8, b + 8, 17, 1);
        }
        const lines = works ? ['DAD: "IT WORKS! WHAT DID YOU DO?"', '"I DON\'T KNOW. WHAT DID YOU DO?"'] : Font.wrap('DAD: "' + dad + '"', W - 24);
        r(g, INK, 6, 6, W - 12, 24); lines.forEach((l, n) => Font.draw(g, l, W / 2, (lines.length > 1 ? 10 : 15) + n * 9, n && works ? PAPER : GOLD, 1, 0.5));
        const key = Input.touch ? 0 : Font.width(Input.name('action')) + 6, wide = Font.width(verb) + key + 10, bx = Math.round((W - wide) / 2);
        r(g, PAPER, bx - 1, H - 20, wide + 2, 15); r(g, INK, bx, H - 19, wide, 13); if (key) { r(g, '#c8c4d8', bx + 2, H - 17, key - 2, 9); Font.draw(g, Input.name('action'), bx + 4, H - 15, INK); } Font.draw(g, verb, bx + key + 5, H - 15, PAPER);
        g.restore();
      },
    });
  }
  return { open };
})();
