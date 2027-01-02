'use strict';
// Start Crap: the maps. Where everything stands, what can be walked through, and painting it. StartCrap.map is whichever one's in use, and map.use(name) changes it.
// The crossroads is in here. The city before it was abandoned is in town.js, and gets added with map.add(name, plan):
// skin(thing, id) changes what something looks like, until it's tidied.
// put(thing) and take(thing) add something while it's being played, like a building, and take it away again. tidy() takes them all away.
// lift(car) takes one of the things off the ground, and drop(car, id, x, y) sets it down somewhere else, turned the way id is. tidy() puts them all back.
//   { W, H, things: [{ id, x, y }], shut(x, y): what's there besides the things, like water, paint(g): the ground, before shadows, gate: [x, y] => whether that's in the gate's way }
// Everything is in pixels of the map. The ground is 32 x 32 tiles, and getting around is worked out in 8 x 8 cells, both as in StarCraft.
StartCrap.map = (() => {
  const T = 32, CELL = 8, ART = [StartCrap.sprites, StartCrap.townSprites, StartCrap.rebelSprites, StartCrap.cardSprites, StartCrap.baseSprites], { frames, props } = ART[0], sheets = {}, maps = {}, map = {};
  let ready = false;
  for (const art of ART.slice(1)) { Object.assign(frames, art.frames); Object.assign(props, art.props); }

  function luck(seed) { let h = seed | 0; return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const inside = (list, x, y) => { let yes = false; for (let i = 0, j = list.length - 1; i < list.length; j = i++) { const [a, b] = list[i], [c, d] = list[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) yes = !yes; } return yes; };
  function foot({ id, x, y }, more = 0) {            // the ground it stands on: an outline, or null
    const p = props[id] || {};
    if (p.a) return [[x, y + more], [x - p.a - more * 2, y - p.a / 2], [x + p.b - p.a, y - (p.a + p.b) / 2 - more], [x + p.b + more * 2, y - p.b / 2]];
    if (p.car) { const [long, wide, flip] = p.car, m = more; return [[-long / 2 - m, -wide / 2 - m], [long / 2 + m, -wide / 2 - m], [long / 2 + m, wide / 2 + m], [-long / 2 - m, wide / 2 + m]].map(([u, v]) => flip ? [x + v - u, y + (u + v) / 2] : [x + u - v, y + (u + v) / 2]); }
    return null;
  }
  function stamp(g, name, x, y) { const f = frames[name]; if (f) g.drawImage(sheets[f[0]], f[1], f[2], f[3], f[4], Math.round(x) - f[5], Math.round(y) - f[6], f[3], f[4]); }

  // ---- the crossroads ----
  function crossroads() {
  const WIDE = 24, TALL = 20, W = WIDE * T, H = TALL * T, CX = 384, CY = 330, ROAD = 46;
  // Two roads cross, each running 2 across for 1 down. -> how far (x, y) is from the middle of the nearer one
  const off = (x, y) => Math.min(Math.abs(y - x / 2 - (CY - CX / 2)), Math.abs(y + x / 2 - (CY + CX / 2)));

  // ---- what stands where ----
  const flats = [], things = [];
  const put = (id, x, y) => (props[id] && props[id].flat ? flats : things).push({ id, x: Math.round(x), y: Math.round(y) });
  for (let k = -5; k <= 5; k++) if (Math.abs(k) > 1.9) { put('stripe-1', CX + k * 58, CY + k * 29); put('stripe-2', CX + k * 58, CY - k * 29); }
  for (const s of [-1, 1]) { put('crossing-1', CX + s * 104, CY + s * 52); put('crossing-2', CX + s * 104, CY - s * 52); }
  for (const [id, x, y] of [
    ['crack1', 390, 318], ['crack2', 200, 262], ['crack3', 540, 270], ['crack2', 300, 384], ['crack1', 600, 446], ['crack3', 440, 356], ['manhole', 352, 338], ['manhole', 566, 236],
    ['vines1', 268, 300], ['vines2', 470, 392], ['vines3', 520, 232], ['vines1', 640, 470], ['vines2', 130, 210], ['vines3', 210, 430], ['vines2', 408, 262],
    ['office', 384, 236], ['flats', 122, 362], ['mart', 654, 366], ['diner', 392, 512],
    ['cara-1', 262, 246], ['carb-2', 236, 424], ['cara-2', 612, 206], ['carb-1', 566, 436], ['bus-2', 494, 290], ['carb-1', 330, 312],
    ['lamp', 300, 226], ['lamp', 470, 446], ['signal', 292, 372], ['signal', 482, 238], ['rubble1', 448, 196], ['rubble2', 200, 338], ['rubble1', 560, 356],
  ]) put(id, x, y);

  // The rest is luck, but the same luck every time: it's thicker toward the edges
  const solid = things.slice(), rnd = luck(7), covers = (t, x, y, more) => { const f = foot(t, more); return f ? inside(f, x, y) : Math.hypot(t.x - x, (t.y - y) * 2) < more + 6; };
  for (let i = 0; i < 420; i++) {
    const x = rnd() * (W + 20) - 10, y = rnd() * (H + 30), edge = Math.min(x, y, W - x, H + 14 - y), kind = rnd(), tree = kind < 0.42;
    if (off(x, y) < ROAD + (tree ? 16 : 4) && edge > 6 || solid.some(t => covers(t, x, y, tree ? 22 : 12))) continue;
    if (things.some(t => Math.hypot(t.x - x, (t.y - y) * 1.6) < (tree ? /tree/.test(t.id) ? 34 : 14 : 13)) || tree && edge > 90 && rnd() < 0.6) continue;
    put(tree ? 'tree' + (1 + Math.floor(rnd() * 3)) : kind < 0.7 ? 'bush' + (1 + Math.floor(rnd() * 3)) : 'fern' + (1 + Math.floor(rnd() * 2)), x, y);
  }

  function paint(g) {
    const rnd = luck(3), grown = [];
    for (let j = 0; j <= TALL; j++) for (let i = 0; i <= WIDE; i++) grown.push(off(i * T, j * T) > ROAD + rnd() * 22 - 8 || rnd() < 0.03 ? 1 : 0);
    for (let j = 0; j < TALL; j++) for (let i = 0; i < WIDE; i++) { const n = j * (WIDE + 1) + i, key = [grown[n], grown[n + 1], grown[n + WIDE + 1], grown[n + WIDE + 2]].join(''); stamp(g, 'ground-' + key + '-' + Math.floor(rnd() * (key === '0000' || key === '1111' ? 4 : 2)), i * T, j * T); }
    for (const t of flats) stamp(g, t.id, t.x, t.y);
  }
  return { W, H, things, paint };
  }

  // ---- any map, from its plan ----
  function build({ W, H, things, paint, shut: also, gate }) {
  let floor = null;
  // What's in the way
  const across = W / CELL, down = H / CELL, shut = new Uint8Array(across * down);          // 1: can't walk there. 2: can't throw past it either
  function block(t) {
    const p = props[t.id], f = foot(t, 3); if (!p || t.up) return; const xs = f ? f.map(q => q[0]) : [t.x - 99, t.x + 99], ys = f ? f.map(q => q[1]) : [t.y - 99, t.y + 99], cell = (n, most) => Math.max(0, Math.min(most, Math.floor(n / CELL)));
    for (let j = cell(Math.min(...ys), down - 1); j <= cell(Math.max(...ys), down - 1); j++) for (let i = cell(Math.min(...xs), across - 1); i <= cell(Math.max(...xs), across - 1); i++) {
      const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, n = j * across + i;
      if (f ? inside(f, x, y) : p.r && Math.hypot(x - t.x, (y - t.y) * 1.7) < p.r + 2) shut[n] = p.a && !p.low ? 2 : Math.max(1, shut[n]);
    }
  }
  const added = [], always = new Uint8Array(shut.length), gated = []; let locked = true;      // added: whatever's been put there since. always: what's there whatever gets moved
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) { const n = j * across + i, x = (i + 0.5) * CELL, y = (j + 0.5) * CELL; if (gate && gate(x, y)) gated.push(n); always[n] = i < 1 || j < 2 || i > across - 2 || j > down - 2 ? 2 : also ? also(x, y) : 0; }
  function survey() { shut.set(always); for (const t of things) block(t); for (const t of added) block(t); if (locked) for (const n of gated) shut[n] = Math.max(1, shut[n]); }
  const lock = on => { locked = on; survey(); }; survey();      // the gate can be thrown over, but not walked through
  const wall = (x, y) => { const i = Math.floor(x / CELL), j = Math.floor(y / CELL); return i < 0 || j < 0 || i >= across || j >= down ? 2 : shut[j * across + i]; };
  function clear(x0, y0, x1, y1, what = 1) {         // a straight line with nothing in the way
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3);
    for (let k = 0; k <= n; k++) if (wall(x0 + (x1 - x0) * k / (n || 1), y0 + (y1 - y0) * k / (n || 1)) >= what) return false;
    return true;
  }
  const middle = (x, y) => [(Math.floor(x / CELL) + 0.5) * CELL, (Math.floor(y / CELL) + 0.5) * CELL];
  function nearest(x, y) {                           // the closest open spot to there
    if (!wall(x, y)) return [x, y];
    let best = null, least = 1e9;
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) if (!shut[j * across + i]) { const u = (i + 0.5) * CELL, v = (j + 0.5) * CELL, d = (u - x) ** 2 + (v - y) ** 2; if (d < least) { least = d; best = [u, v]; } }
    return best;
  }
  // The way from one place to another, as corners to walk to in turn. If it can't be reached, as close as it gets. careful: one cell at a time, for whoever got caught on a corner
  function route(x0, y0, x1, y1, careful = false) {
    [x1, y1] = nearest(x1, y1);
    if (!careful && clear(x0, y0, x1, y1)) return [[x1, y1]];
    [x0, y0] = nearest(x0, y0);
    const id = (x, y) => Math.floor(y / CELL) * across + Math.floor(x / CELL), from = id(x0, y0), to = id(x1, y1), tx = to % across, ty = Math.floor(to / across);
    const cost = new Float32Array(across * down).fill(1e9), back = new Int32Array(across * down).fill(-1), done = new Uint8Array(across * down);
    const guess = n => { const a = Math.abs(n % across - tx), b = Math.abs(Math.floor(n / across) - ty); return Math.max(a, b) + Math.min(a, b) * 0.414; };
    const heap = [[guess(from), from]]; let close = from; cost[from] = 0;
    const add = it => { heap.push(it); let i = heap.length - 1; while (i) { const up = i - 1 >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
    const take = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top[1]; };
    while (heap.length) {
      const n = take(); if (done[n]) continue; done[n] = 1;
      if (guess(n) < guess(close)) close = n;
      if (n === to) break;
      const i = n % across, j = Math.floor(n / across);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        if (!a && !b || i + a < 0 || j + b < 0 || i + a >= across || j + b >= down) continue;
        const q = n + b * across + a; if (shut[q] || a && b && (shut[n + a] || shut[n + b * across])) continue;      // no cutting corners
        const c = cost[n] + (a && b ? 1.414 : 1); if (c < cost[q]) { cost[q] = c; back[q] = n; add([c + guess(q), q]); }
      }
    }
    const cells = []; for (let n = close; n !== -1; n = back[n]) cells.unshift([(n % across + 0.5) * CELL, (Math.floor(n / across) + 0.5) * CELL]);
    if (close === to) cells.push([x1, y1]);
    if (careful) return cells;
    const out = []; let x = x0, y = y0;              // pull it tight, like a string
    for (let i = 0; i < cells.length;) { let far = i; for (let k = i; k < cells.length; k++) if (clear(x, y, ...cells[k])) far = k; [x, y] = cells[far]; out.push([x, y]); i = far + 1; }
    return out;
  }

  // ---- painting ----
  function paintFloor() {
    floor = makeCanvas(W, H); const g = floor.getContext('2d'); paint(g);
    for (const t of things) if (!moves(t)) stamp(g, '~' + t.id, t.x, t.y);
  }
  const moves = t => /(car[abc]|parts)-[12]$/.test(t.first || t.id);      // a car or a crate, which a forklift could pick up. so its shadow isn't painted on the floor
  // Someone can be behind one end of a building and in front of the other. So anything long is drawn in upright strips, and each
  // strip stands where the building's near edge is, in that strip
  let strips = [];
  function slice(t) {
    const f = frames[t.id], outline = foot(t);
    if (!outline) { strips.push({ t, y: t.y, f, sx: 0, w: f[3], x: t.x - f[5], top: t.y - f[6] }); return; }
    const xs = outline.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    for (let s = 0; s < f[3]; s += 8) {
      const w = Math.min(8, f[3] - s), x = Math.max(x0 + 0.1, Math.min(x1 - 0.1, t.x - f[5] + s + w / 2)); let near = -1e9;
      outline.forEach(([a, b], i) => { const [c, d] = outline[(i + 1) % outline.length]; if (Math.min(a, c) <= x && Math.max(a, c) >= x && a !== c) near = Math.max(near, b + (d - b) * (x - a) / (c - a)); });
      strips.push({ t, y: near, f, sx: s, w, x: t.x - f[5] + s, top: t.y - f[6] });
    }
  }
  const sort = () => strips.sort((a, b) => a.y - b.y);
  for (const t of things) slice(t); sort();
  function put(t) { block(t); added.push(t); slice(t); sort(); }
  function take(t) { if (!added.includes(t)) return; added.splice(added.indexOf(t), 1); survey(); strips = strips.filter(s => s.t !== t); }
  function lift(t) { if (!t.first) t.first = t.id; if (!t.home) t.home = [t.x, t.y]; t.up = true; survey(); strips = strips.filter(s => s.t !== t); }
  function drop(t, id, x, y) { t.up = false; t.x = x; t.y = y; skin(t, id); survey(); }
  function skin(t, id) { if (!t.first) t.first = t.id; t.id = id; strips = strips.filter(s => s.t !== t); slice(t); sort(); }
  const tidy = () => { for (const t of [...added].reverse()) take(t); for (const t of things) { if (t.home) { [t.x, t.y] = t.home; t.home = null; t.up = false; } if (t.first) { skin(t, t.first); t.first = null; } } survey(); };
  // list: whoever is on the map, as { y, draw(g) }. (cx, cy) is the upper left of the screen
  function draw(g, cx, cy, w, h, list, under) {
    if (!floor) paintFloor();
    g.drawImage(floor, cx, cy, w, h, 0, 0, w, h);
    g.save(); g.translate(-cx, -cy);
    for (const t of things) if (moves(t) && !t.up) stamp(g, '~' + t.id, t.x, t.y);
    for (const t of added) stamp(g, '~' + t.id, t.x, t.y);
    under(g);
    const seen = strips.filter(s => s.x < cx + w && s.x + s.w > cx && s.top < cy + h && s.top + s.f[4] > cy), all = [...list].sort((a, b) => a.y - b.y);
    for (const s of seen) { while (all.length && all[0].y < s.y) all.shift().draw(g); g.drawImage(sheets[s.f[0]], s.f[1] + s.sx, s.f[2], s.w, s.f[4], s.x, s.top, s.w, s.f[4]); }
    for (const it of all) it.draw(g);
    g.restore();
  }
  function small(w, h) { if (!floor) paintFloor(); const c = makeCanvas(w, h), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(floor, 0, 0, w, h); g.fillStyle = '#8f8a7c'; for (const t of things) if (props[t.id] && props[t.id].a && !props[t.id].low) { const f = foot(t); g.beginPath(); f.forEach(([x, y]) => g.lineTo(x * w / W, y * h / H)); g.fill(); } return c; }

  return { W, H, draw, small, route, clear, wall, middle, nearest, things, lock, put, take, lift, drop, skin, tidy, foot, inside };
  }

  const all = ART.flatMap(art => Object.entries(art.sheets)); let left = all.length;
  for (const [name, data] of all) { const img = sheets[name] = new Image(); img.onload = () => { if (!--left) ready = true; }; img.src = data; }
  for (const art of ART) art.sheets = null;                   // unpacked now, so the packed ones can go
  const add = (name, plan) => { maps[name] = build(plan); }, use = name => { Object.assign(map, maps[name]); map.name = name; };
  add('crossroads', crossroads()); use('crossroads');
  return Object.defineProperty(Object.assign(map, { frames, stamp, add, use, luck }), 'ready', { get: () => ready });
})();
