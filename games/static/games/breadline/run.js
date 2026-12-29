'use strict';
// Breadline: the rules, with nothing drawn. A plain function of a seed, so scripts can play it.
//
// The board is a queue of people, nine to a line. Those with bread are in the way. The hungry are the gaps.
// You're handed 3, 4 or 5 lumps of dough, shape them into one loaf, and drop it. All of it has to be used.
//   - Whoever the loaf lands on is fed. What's left over sits on top, as loose bread.
//   - A line where everyone is fed goes home. Then loose bread falls, lump by lump, as far as it can, which may feed the next
//     line. So leftovers are never wasted, if they were left in the right place.
//   - Another line joins at the back after a loaf or two (run.due says how many), and at once if the queue is short.
//   - It's over when the queue, or the bread on it, doesn't fit any more, or as soon as bread is in the way of every line.
//
//   run.rows                 from the back of the queue up: { people, full: [9], came: [9], id }. people: false for a row of loose bread
//   run.next                 lumps of dough: [now, after that, ...]
//   run.fits(cells)          could this shape be made? cells: [[x, y], ...], y counting up
//   run.lands(cells)         how far down it goes, and who it feeds: { by, feeds: [[x, row]] }
//   run.drop(cells)          -> steps to show, in order: { kind, rows, ... }. kinds: land, home (ids), crumble, join, stuck (blocked), closed
Object.assign(Breadline, { WIDE: 9, TALL: 9, HANDS: 4 });    // HANDS: rows above the queue to shape dough in

Breadline.run = function (seed) {
  const { WIDE, TALL, HANDS } = Breadline, SHORTER = 0.012, FEWEST = 5;       // FEWEST: hungry people in a line
  let s = seed >>> 0, bag = [], ids = 0, owed = 0;
  const random = () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const roll = n => Math.floor(random() * n);
  const run = { rows: [], next: [], fed: 0, home: 0, loaves: 0, due: 2, best: 0, over: false };

  // A line has 5 to 7 hungry people, and a loaf is 4 lumps or so. A new line every 2 loaves uses up all the bread, with some to spare
  // for mistakes. It gets harder by shortage: lines come closer together, until there can't be enough for everyone
  const ration = () => {
    if (!bag.length) { bag = [3, 4, 5, 3, 4, 5]; for (let i = bag.length - 1; i > 0; i--) { const j = roll(i + 1); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
    return bag.pop();
  };
  const gap = () => { owed += Math.max(1, 2 - run.loaves * SHORTER); const n = Math.floor(owed); owed -= n; return n; };     // loaves until the next line
  function line() {
    const hungry = FEWEST + roll(3), full = Array(WIDE).fill(true);
    let x = roll(WIDE);
    for (let left = hungry; left > 0;) {             // mostly side by side, as friends are. more so at first
      if (full[x]) { full[x] = false; left--; }
      x = random() < (ids < 8 ? 0.97 : 0.85) ? x + 1 : roll(WIDE);
      if (x >= WIDE) x = roll(WIDE);
    }
    return { people: true, full, came: full.slice(), id: ids++ };
  }
  const people = () => run.rows.filter(row => row.people).length;
  const full = (x, y) => x < 0 || x >= WIDE || y < 0 || !!(run.rows[y] && run.rows[y].full[x]);
  const picture = () => run.rows.map(row => ({ ...row, full: row.full.slice() }));

  run.fits = cells => {
    const has = new Set(cells.map(c => c.join())), seen = new Set(), go = [cells[0]];
    while (go.length) { const [x, y] = go.pop(), k = x + ',' + y; if (!has.has(k) || seen.has(k)) continue; seen.add(k); go.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
    return cells.length === run.next[0] && has.size === cells.length && seen.size === has.size && cells.every(([x, y]) => x >= 0 && x < WIDE && y >= 0 && y < HANDS);
  };
  run.lands = cells => {                             // cells have y from 0, the lowest row of the hands, which is row TALL of the board
    let by = 0;
    while (cells.every(([x, y]) => !full(x, y + TALL - by - 1))) by++;
    const at = cells.map(([x, y]) => [x, y + TALL - by]);
    return { by, at, feeds: at.filter(([x, y]) => run.rows[y] && run.rows[y].people) };
  };
  const put = (x, y) => { while (run.rows.length <= y) run.rows.push({ people: false, full: Array(WIDE).fill(false), id: -1 }); run.rows[y].full[x] = true; };
  const trim = () => { while (run.rows.length && !run.rows[run.rows.length - 1].people && !run.rows[run.rows.length - 1].full.some(Boolean)) run.rows.pop(); };

  function crumble() {
    const moved = [];
    for (let y = 1; y < run.rows.length; y++) if (!run.rows[y].people) for (let x = 0; x < WIDE; x++) if (run.rows[y].full[x]) {
      let to = y;
      while (!full(x, to - 1)) to--;
      if (to < y) { run.rows[y].full[x] = false; run.rows[to].full[x] = true; moved.push([x, y, to]); }
    }
    trim();
    return moved;
  }
  function join(steps) { run.rows.unshift(line()); run.due = gap(); steps.push({ kind: 'join', rows: picture() }); }

  // Can no line ever go home again? -> the hungry people bread can't get to, as [x, row], or null while there's hope.
  // Until a line goes home, bread only piles up and lines only join at the back. So it's hopeless once every line has someone
  // out of reach, and too few columns are clear all the way down to finish any line that could still join
  run.stuck = () => {
    const clear = Array(WIDE).fill(true), blocked = [];
    let hope = false;
    for (let y = run.rows.length - 1; y >= 0; y--) {
      const row = run.rows[y], cut = [];
      if (row.people) for (let x = 0; x < WIDE; x++) if (!row.full[x] && !clear[x]) cut.push([x, y]);
      if (row.people && !cut.length) hope = true;
      blocked.push(...cut);
      for (let x = 0; x < WIDE; x++) if (row.full[x]) clear[x] = false;
    }
    return hope || clear.filter(Boolean).length >= FEWEST ? null : blocked;
  };
  run.drop = cells => {
    const steps = [], { at, by } = run.lands(cells);
    for (const [x, y] of at) put(x, y);
    run.next.shift(); run.next.push(ration()); run.loaves++; run.due--;
    steps.push({ kind: 'land', rows: picture(), at, by });
    let chain = 0;
    const settle = () => {
      for (;;) {
        const going = run.rows.filter(row => row.people && row.full.every(Boolean));
        if (!going.length) return;
        chain += going.length;
        const fed = going.reduce((n, row) => n + row.came.filter(f => !f).length, 0);
        run.fed += fed; run.home += going.length;
        steps.push({ kind: 'home', rows: picture(), ids: going.map(row => row.id), fed, chain });
        run.rows = run.rows.filter(row => !going.includes(row));
        const before = picture(), moved = crumble();
        steps.push({ kind: 'crumble', rows: picture(), before, moved });
      }
    };
    settle();
    run.best = Math.max(run.best, chain);
    if (run.due <= 0) join(steps);
    while (people() < 3) join(steps);
    const blocked = run.stuck();
    if (blocked && run.rows.length <= TALL) { run.over = true; steps.push({ kind: 'stuck', rows: picture(), blocked }); }
    if (run.rows.length > TALL) { run.over = true; steps.push({ kind: 'closed', rows: picture() }); }
    return steps;
  };

  for (let i = 0; i < 3; i++) run.rows.unshift(line());
  for (let i = 0; i < 4; i++) run.next.push(ration());
  return run;
};
