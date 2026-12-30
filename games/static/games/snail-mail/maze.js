'use strict';
// The mazes, always the same three. There is exactly one way between any two squares.
//   SnailMail.maze(n) -> { w, h, open(x, y, dir), start: [x, y], goal: [x, y], far, time }     n: 0 to LETTERS - 1. far: steps from start to goal. time: seconds
//   SnailMail.run(n)  -> the snail in it: { maze, x, y, dir, k, moving, slime, left, away, home, late, update(dt, [x, y]), head(dx, dy), again() }
//     x, y: the square it's on, or on its way from, and k is how far along it is. slime: the squares it has been on. away: has it set off? the clock waits until then
// A snail is slow, except on its own slime. After running out of time the slime is still there, so every try gets easier.
Object.assign(SnailMail, (() => {
  // wander: how often the digging starts again from somewhere it has been. more of it makes more forks, and more wrong turns. the last seed is the most
  // tempting out of 1500: 15 wrong turns along the way that go on for three squares or more. somebody who guesses at every fork needs around 52 seconds,
  // and it would be 60 without the slime. the middle one was picked the same way: all 9 of its wrong turns go on for three squares or more, and guessing
  // takes around 23 seconds
  const LEVELS = [
    { w: 6, h: 4, seed: 1986, wander: 0, time: 22 },
    { w: 11, h: 8, seed: 12211098, wander: 0.25, time: 34 },
    { w: 17, h: 12, seed: 8768319, wander: 0.1, time: 55 },
  ];
  const SLOW = 3.4, FAST = 7, DX = Dir.dx, DY = Dir.dy;      // squares a second
  function maze(n) {
    const { w, h, wander, time } = LEVELS[n]; let { seed } = LEVELS[n];
    const random = () => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0; return ((seed ^ seed >>> 13) >>> 0) / 4294967296; };
    const ways = new Uint8Array(w * h), inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    const open = (x, y, dir) => !!(ways[y * w + x] >> dir & 1);
    const been = new Set([0]), path = [[0, 0]];
    while (path.length) {                            // dig until there's nowhere new to go, then back up
      const spot = wander && random() < wander ? Math.floor(random() * path.length) : path.length - 1, [x, y] = path[spot], free = [0, 1, 2, 3].filter(d => inside(x + DX[d], y + DY[d]) && !been.has((y + DY[d]) * w + x + DX[d]));
      if (!free.length) { path.splice(spot, 1); continue; }
      const d = free[Math.floor(random() * free.length)], nx = x + DX[d], ny = y + DY[d];
      ways[y * w + x] |= 1 << d; ways[ny * w + nx] |= 1 << (d + 2) % 4;
      been.add(ny * w + nx); path.push([nx, ny]);
    }
    const steps = new Map([[0, 0]]), queue = [[0, 0]]; let goal = [0, 0], far = 0;      // the mailbox is as far away as can be
    for (const [x, y] of queue) {
      const here = steps.get(y * w + x);
      if (here > far) { far = here; goal = [x, y]; }
      for (let d = 0; d < 4; d++) { const key = (y + DY[d]) * w + x + DX[d]; if (open(x, y, d) && !steps.has(key)) { steps.set(key, here + 1); queue.push([x + DX[d], y + DY[d]]); } }
    }
    return { w, h, open, start: [0, 0], goal, far, time };
  }

  function run(n) {
    const m = maze(n), it = { maze: m, slime: new Set(['0,0']) };
    let cruise = null;                               // which way a tap sent it. it follows the path from there until there's a choice
    it.again = () => { Object.assign(it, { x: m.start[0], y: m.start[1], dir: 0, k: 0, moving: false, left: m.time, away: false, home: false, late: false }); cruise = null; };
    it.again();
    const can = d => d !== null && m.open(it.x, it.y, d), go = d => { it.dir = d; it.moving = it.away = true; };
    it.head = (dx, dy) => {
      const list = [dx < 0 ? 2 : 0, dy < 0 ? 3 : 1]; if (Math.abs(dy) > Math.abs(dx)) list.reverse();
      if (it.moving) { if (list[0] === (it.dir + 2) % 4) back(); cruise = list[0]; } else { cruise = list.find(can); if (cruise === undefined) cruise = null; }
    };
    function back() { it.x += DX[it.dir]; it.y += DY[it.dir]; it.dir = (it.dir + 2) % 4; it.k = 1 - it.k; }
    function choose(want) {
      const free = want.filter(can), turn = free.find(d => d % 2 !== it.dir % 2);
      if (free.length) { cruise = null; go(turn === undefined ? free[0] : turn); return; }
      if (want.length || cruise === null) { it.moving = false; return; }
      if (can(cruise) && cruise !== (it.dir + 2) % 4) { go(cruise); cruise = it.dir; return; }
      const on = [0, 1, 2, 3].filter(d => can(d) && d !== (it.dir + 2) % 4);
      if (on.length === 1) { go(on[0]); cruise = on[0]; } else { it.moving = false; cruise = null; }
    }
    it.update = (dt, [px, py]) => {
      if (it.home || it.late) return;
      const want = [...(px ? [px < 0 ? 2 : 0] : []), ...(py ? [py < 0 ? 3 : 1] : [])];
      if (!it.moving) choose(want); else if (want.length === 1 && want[0] === (it.dir + 2) % 4) { cruise = null; back(); }
      if (it.away && (it.left -= dt) <= 0) { it.left = 0; it.late = true; return; }
      if (!it.moving) return;
      const nx = it.x + DX[it.dir], ny = it.y + DY[it.dir];
      it.k += dt * (it.slime.has(nx + ',' + ny) && it.slime.has(it.x + ',' + it.y) ? FAST : SLOW);
      if (it.k < 1) return;
      it.x = nx; it.y = ny; it.slime.add(nx + ',' + ny);
      const over = it.k - 1; it.k = 0;
      if (nx === m.goal[0] && ny === m.goal[1]) { it.home = true; it.moving = false; return; }
      choose(want); if (it.moving) it.k = Math.min(over, 0.5);
    };
    return it;
  }
  return { maze, run };
})());
