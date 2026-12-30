'use strict';
// Something with pages, held up close, one page at a time. magazine.js and newspaper.js are read with this.
//   Pages.open({ w, h, count, page(n), label(n), spin, done })
//     page       paints nothing: gives the canvas of that page, w x h. it's asked for on every frame, so keep it
//     label      what it says under the page
//     spin       it comes in spinning, as in old films
//     done       called when it's put down
const Pages = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function open({ w: W, h: H, count, page, label, spin = false, done = () => { } }) {
    const last = count - 1, TURN = 0.28, SPIN = spin ? 0.9 : 0; let n = 0, from = null, time = 0, corner = null, coming = SPIN;      // from: the page that's being turned, until it's flat
    const leave = () => { Sound.hiss(0.08, 0.02); Engine.pop(); done(); };
    const go = by => { if (coming > 0) { coming = 0; return; } if (n + by < 0) return; if (n + by > last) { leave(); return; } from = n; n += by; time = 0; Sound.hiss(0.16, 0.03); };
    if (spin) [0, 1, 2, 3].forEach(i => setTimeout(() => Sound.hiss(0.1, 0.015 + i * 0.006), i * 220)); else Sound.hiss(0.12, 0.03);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 30), h / (H + 22)) * 4) / 4),
      update(dt) {
        time += dt; coming -= dt; if (time > TURN) from = null;
        if (Input.hit('cancel')) leave(); else if (Input.hit('left') || Input.hit('up')) go(-1); else if (['right', 'down', 'action', 'fire'].some(Input.hit)) go(1);
      },
      pointer(type, x, y) {
        if (type !== 'down' || !corner) return;
        x -= corner[0]; y -= corner[1];
        if (x < -14 || y < 0 || x >= W + 14 || y >= H) leave(); else go(x < W * 0.35 ? -1 : 1);
      },
      draw(g, w, h) {
        const x = Math.floor((w - W) / 2), y = Math.floor((h - H - 10) / 2);
        corner = [x, y];
        r(g, 'rgba(6,6,18,.8)', 0, 0, w, h);
        if (coming > 0) {
          const k = 1 - coming / SPIN;
          g.save(); g.translate(x + W / 2, y + H / 2); g.rotate((1 - k) * Math.PI * 6); g.scale(k, k); g.drawImage(page(n), -W / 2, -H / 2); g.restore();
          return;
        }
        r(g, '#101018', x - 2, y - 2, W + 6, H + 5); r(g, '#c8c4b4', x, y, W + 3, H + 2); r(g, '#e8e4d4', x, y, W + 1, H + 1);
        if (from === null) g.drawImage(page(n), x, y);
        else {                                       // the page that moves is held at the left
          const on = n > from, k = Math.min(1, time / TURN), wide = Math.round(W * (on ? 1 - k : k));
          g.drawImage(page(on ? n : from), x, y); r(g, 'rgba(10,10,30,.3)', x + wide, y, Math.min(8, W - wide), H);
          if (wide) g.drawImage(page(on ? from : n), 0, 0, W, H, x, y, wide, H);
        }
        r(g, 'rgba(20,16,40,.25)', x, y, 2, H); r(g, 'rgba(20,16,40,.1)', x + 2, y, 3, H);
        if (last) for (let i = 0; i < 5; i++) { if (n) r(g, '#f4f1e4', x - 12 + i, y + H / 2 - i, 1, i * 2 + 1); r(g, n < last ? '#f4f1e4' : '#5a5868', x + W + 13 - i, y + H / 2 - i, 1, i * 2 + 1); }
        Font.draw(g, label(n), x + W / 2, y + H + 6, '#8a8698', 1, 0.5);
      },
    });
  }
  return { open };
})();
