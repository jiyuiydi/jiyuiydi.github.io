'use strict';
// Vague: building one floor of the dungeon. A plain function of a seed, so a script can check thousands of them.
//
// Rogue's way: a 3 x 3 grid of cells, each with one room or just a bend in the corridor. Cells are joined one at a
// time until all are, so every room can be reached. A room stays clear of its cell's right and bottom edge, which
// leaves space there for corridors to turn.
const Vague = {};

// A repeatable random number maker: roll(n) is a whole number from 0 to n - 1
Vague.dice = seed => {
  let s = seed | 0;
  return n => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n);
  };
};

Vague.floor = (() => {
  const W = 32, H = 24, CW = 10, CH = 8, ROCK = 0, ROOM = 1, HALL = 2;
  const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  // -> { map[y][x], rooms: [{ x, y, w, h }], start, stairs, roomAt(x, y), steps(x, y) }
  // steps gives how far every square is from (x, y) on foot, or -1
  function build(seed) {
    const roll = Vague.dice(seed), map = Array.from({ length: H }, () => Array(W).fill(ROCK));
    const gone = new Set(), cells = [];
    for (let n = roll(4); n > 0; n--) gone.add(roll(9));
    for (let c = 0; c < 9; c++) {
      const x = 1 + c % 3 * CW, y = Math.floor(c / 3) * CH;
      if (gone.has(c)) { cells.push({ x: x + 2 + roll(5), y: y + 2 + roll(4), w: 1, h: 1, gone: true }); continue; }
      const w = 3 + roll(5), h = 2 + roll(4);
      cells.push({ x: x + 1 + roll(8 - w), y: y + 1 + roll(6 - h), w, h });
    }
    for (const r of cells) for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) map[r.y + j][r.x + i] = r.gone ? HALL : ROOM;

    const beside = c => [c % 3 < 2 ? c + 1 : -1, c % 3 ? c - 1 : -1, c < 6 ? c + 3 : -1, c - 3].filter(n => n >= 0);
    const joined = new Set([roll(9)]), links = new Map(), link = (a, b) => links.set(Math.min(a, b) * 9 + Math.max(a, b), [Math.min(a, b), Math.max(a, b)]);
    while (joined.size < 9) {
      const open = [...joined].flatMap(a => beside(a).filter(b => !joined.has(b)).map(b => [a, b])), [a, b] = open[roll(open.length)];
      link(a, b); joined.add(b);
    }
    for (let n = roll(5); n > 0; n--) { const a = roll(9), near = beside(a); link(a, near[roll(near.length)]); }

    const dig = (x, y) => { if (!map[y][x]) map[y][x] = HALL; };
    for (const [a, b] of links.values()) {           // straight out, one turn sideways, and straight in
      const A = cells[a], B = cells[b], across = b === a + 1;
      const [from, to, far, size] = across ? ['x', 'y', 'w', 'h'] : ['y', 'x', 'h', 'w'];
      const put = (along, side) => across ? dig(along, side) : dig(side, along);
      const start = A[from] + A[far], end = B[from] - 1, s0 = A[to] + roll(A[size]), s1 = B[to] + roll(B[size]);
      const first = start + 1, turn = first + roll(Math.max(1, end - first));      // never along a room's own wall
      for (let i = start; i <= turn; i++) put(i, s0);
      for (let i = Math.min(s0, s1); i <= Math.max(s0, s1); i++) put(turn, i);
      for (let i = turn; i <= end; i++) put(i, s1);
    }

    function steps(x, y) {
      const far = map.map(row => row.map(() => -1)), queue = [[x, y]];
      far[y][x] = 0;
      for (const [i, j] of queue) for (const [dx, dy] of WAYS) {
        const u = i + dx, v = j + dy;
        if (map[v] && map[v][u] && far[v][u] < 0) { far[v][u] = far[j][i] + 1; queue.push([u, v]); }
      }
      return far;
    }
    const rooms = cells.filter(r => !r.gone), home = rooms[roll(rooms.length)];
    const start = { x: home.x + (home.w >> 1), y: home.y + (home.h >> 1) }, far = steps(start.x, start.y);
    const last = rooms.reduce((a, b) => far[b.y][b.x] > far[a.y][a.x] ? b : a);
    const stairs = { x: last.x + roll(last.w), y: last.y + roll(last.h) };
    // Doorways count as being in the room
    const roomAt = (x, y) => rooms.find(r => x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h);
    return { map, rooms, home, start, stairs, roomAt, steps };
  }
  return Object.assign(build, { W, H, ROCK, ROOM, HALL, WAYS });
})();

// Something in the way: closes 1 or 2 corridor squares that can't be walked around, between the start and the stairs.
// -> { gates: [{ x, y, from }], zones } or null if this floor has no good place. from is the square before it, and zones
// are the rooms you can reach before each gate. A closed gate is rock on the map, so nothing walks through it.
Vague.block = (f, roll, many) => {
  const { HALL, WAYS } = Vague.floor, { map, start, stairs } = f, home = f.steps(stairs.x, stairs.y), path = [start];
  while (home[path[path.length - 1].y][path[path.length - 1].x]) {
    const p = path[path.length - 1], [dx, dy] = WAYS.find(([dx, dy]) => map[p.y + dy] && map[p.y + dy][p.x + dx] && home[p.y + dy][p.x + dx] < home[p.y][p.x]);
    path.push({ x: p.x + dx, y: p.y + dy });
  }
  const without = p => { map[p.y][p.x] = 0; const far = f.steps(start.x, start.y); map[p.y][p.x] = HALL; return far; };
  const cuts = path.map((p, n) => ({ ...p, n, from: path[n - 1] })).filter(p => p.n > 1 && map[p.y][p.x] === HALL && !f.roomAt(p.x, p.y)
    && WAYS.filter(([dx, dy]) => map[p.y + dy] && map[p.y + dy][p.x + dx]).length === 2 && without(p)[stairs.y][stairs.x] < 0);
  const before = p => { const far = without(p); return f.rooms.filter(r => far[r.y][r.x] >= 0); };
  const pairs = many === 1 ? cuts.map(p => [p]) : cuts.flatMap(p => cuts.filter(q => q.n > p.n + 2).map(q => [p, q]));
  while (pairs.length) {
    const gates = pairs.splice(roll(pairs.length), 1)[0], zones = gates.map(before);
    if (zones[1]) zones[1] = zones[1].filter(r => !zones[0].includes(r));
    if (zones.some(z => !z.length)) continue;
    for (const p of gates) map[p.y][p.x] = 0;
    return { gates, zones };
  }
  return null;
};
