'use strict';
// Going forward in time: a line with a notch for every year, which lights up from the year you leave to the one you're going to. It stops at every year
// with a front page in the newspaper, holds that up, and goes on when it's put down. So you always see which year it is, and how far apart the news was.
//   Timeline.go(from, to, then)   then: called at the end, before the picture comes back. only forward: with to at or before from, nothing happens
// A button goes straight to the next paper, or to the end. Esc skips the rest of the papers.
const Timeline = (() => {
  const W = 248, H = 132, BAR = 82, LIT = '#f4f1e4', DIM = '#4a4a62', GOLD = '#ffcf5a', DARK = 0.6, LOOK = 0.7, STOP = 0.45, END = 1.9;      // seconds: until it's dark, a look at where it's going, at a paper before it's held up, and at the end
  const AROUND = 2, FEWEST = 9;                      // how many years it shows before and after, and at least in all
  const icon = (r, x, y, lit) => {                   // a folded newspaper, 11 x 13, standing on (x, y)
    const paper = lit ? '#e9e2d0' : '#5c5c74', ink = lit ? '#26222c' : '#34344a';
    r('#08081c', x - 6, y - 14, 13, 15); r(paper, x - 5, y - 13, 11, 13); r(ink, x - 3, y - 11, 7, 2); r(ink, x - 3, y - 7, 3, 4); r(ink, x + 1, y - 7, 3, 1); r(ink, x + 1, y - 5, 3, 1); r(ink, x + 1, y - 3, 2, 1);
  };
  function go(from, to, then = () => { }) {
    if (to <= from) return;
    const all = Newspaper.years(from, to), extra = Math.max(AROUND * 2, FEWEST - (to - from)), first = from - (extra >> 1), last = first + (to - from) + extra;
    const gap = Math.floor((W - 26) / (last - first)), left = Math.floor((W - gap * (last - first)) / 2), at = year => left + Math.round((year - first) * gap), pace = Math.max(0.07, Math.min(0.55, 3.2 / (to - from)));      // seconds for a year
    const rows = all.map(() => 0); all.forEach((year, n) => { if (n && (year - all[n - 1]) * gap < 14) rows[n] = 1 - rows[n - 1]; });      // those too close to the last one stand higher up
    const labels = [];                               // as many years as there's room for, the most important first
    for (const year of [to, from, ...all, ...Array.from({ length: last - first + 1 }, (_, n) => first + n).filter(y => y > from && y < to)]) if (!labels.some(l => Math.abs(at(l) - at(year)) < 21)) labels.push(year);
    let time = 0, now = from, on = from, papers = all.slice(), wait = 0, over = 0, done = false;      // now: how far the light has come. on: the last year it reached. papers: the papers still to come
    [523, 440, 349, 262].forEach((n, i) => setTimeout(() => Sound.tone(n, n, 0.5, 0.03, 'triangle'), i * 160));
    const reach = year => { now = on = year; Sound.tone(300 + (year - from) / (to - from) * 260, 300, 0.04, 0.03); if (year === papers[0]) { wait = STOP; Sound.tone(660, 990, 0.12, 0.03); } else if (year === to) arrive(); };
    const arrive = () => { over = 0.001; [392, 523, 659].forEach((n, i) => Sound.tone(n, n, 0.25 + i * 0.2, 0.03, 'triangle')); };
    const read = () => { wait = 0; Newspaper.open(papers.shift(), () => { if (on === to) arrive(); }); };
    const hurry = () => { if (time < DARK) return; if (over) over = END; else if (wait) read(); else { time = Math.max(time, DARK + LOOK); reach(papers.length ? papers[0] : to); } };
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 12), h / (H + 24)) * 4) / 4),
      update(dt) {
        time += dt;
        if (Input.hit('cancel') && time > DARK && !over) { papers = []; wait = 0; reach(to); }
        else if (['action', 'fire', 'cancel'].some(Input.hit)) hurry();
        if (over) { if ((over += dt) >= END && !done) { done = true; Engine.pop(); Engine.tune(then); } }
        else if (wait) { if ((wait -= dt) <= 0) read(); }
        else if (time > DARK + LOOK) { now += dt / pace; if (now >= on + 1) reach(on + 1); }
      },
      pointer(type) { if (type === 'down') hurry(); },
      draw(g, w, h) {
        g.fillStyle = 'rgba(8,8,28,' + Math.min(1, time / DARK) + ')'; g.fillRect(0, 0, w, h);
        if (time < DARK) return;
        for (let i = 0; i < 40; i++) if ((i + Math.floor(time * 2)) % 9) { g.fillStyle = '#5a608e'; g.fillRect(i * i * 37 % w, i * i * 11 % 97 * h / 97 | 0, 1, 1); }
        const X = Math.floor((w - W) / 2), Y = Math.floor((h - H) / 2), r = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(X + Math.round(x), Y + Math.round(y), Math.round(a), Math.round(b)); };
        const head = at(now);
        Font.draw(g, '' + on, X + W / 2, Y + 4, over ? GOLD : LIT, 5, 0.5);
        r('#08081c', 0, BAR - 8, W, 22);
        r(DIM, 0, BAR, W, 4); r(LIT, 0, BAR, head + 2, 4);
        for (let y = first; y <= last; y++) { const end = y === from || y === to; r(y <= on ? LIT : DIM, at(y), BAR - (end ? 4 : 2), Math.min(2, gap - 1), end ? 12 : 8); }
        for (const [k, side] of [[0, 1], [W - 1, -1]]) for (const i of [2, 5, 8]) r('#08081c', k + i * side, BAR, 1, 4);      // it goes on, both ways
        all.forEach((y, n) => { const lit = y <= on, hop = wait && y === papers[0] ? Math.abs(Math.sin(wait * 14)) * 4 : 0, up = BAR - 8 - rows[n] * 15; if (rows[n]) r(lit ? '#8a8698' : DIM, at(y), up, 1, 12); icon(r, at(y), up - hop, lit); });
        for (const y of labels) Font.draw(g, '' + y, X + at(y) + 1, Y + BAR + 13, y === to ? GOLD : y <= on ? LIT : '#6a6a84', 1, 0.5);
        r(GOLD, at(to) - 1, BAR + 21, 5, 1); if (!over) { r('#ffffff', head - 1, BAR - 1, 4, 6); }
        if (over) Font.draw(g, to - from === 1 ? 'A YEAR LATER' : to - from + ' YEARS LATER', X + W / 2, Y + H - 14, LIT, 2, 0.5);
      },
    });
  }
  return { go };
})();
