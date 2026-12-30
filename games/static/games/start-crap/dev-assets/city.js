'use strict';
// What people left behind, and what grew over it. Each picture's (0, 0) is where it stands: the nearest corner of a building,
// or the middle of the base of anything smaller.
const { random, between, pick, f, mix, lit, ramp, poly, line, rect, oval, group, clip, rough, blob, hull, iso } = require('./lib');
const { GREENS, JUNGLE, DRY, leaf, clump, bush, fern, grass, ivy, tree } = require('./plants');

// ---- buildings ----
// a: how far it runs back to the left. b: how far back to the right. h: how tall
const LEFT = (a, h) => [1, 0.5, 0, 1, -a, -a / 2 - h], RIGHT = h => [1, -0.5, 0, 1, 0, -h];       // flat walls, turned to face each way
const TOP = (a, b, h) => [1, 0.5, 1, -0.5, -a, -a / 2 - h];                                      // u along the left wall, v along the right

function grime(rnd, w, h, n) {
  let out = '';
  for (let i = 0; i < n; i++) { const u = rnd() * w, v = rnd() * h * 0.7, long = between(rnd, 5, h * 0.5); out += poly([[u, v], [u + between(rnd, 0.5, 2.5), v], [u + 0.6, v + long]], pick(rnd, ['#20241e', '#3a2c1e', '#2a3422']), 'opacity="0.3"'); }
  return out;
}
function masonry(rnd, w, h, color, brick) {
  let out = rect(0, 0, w, h, color);
  if (brick) for (let v = 0, j = 0; v < h; v += 2, j++) for (let u = -(j % 2) * 2; u < w; u += 4) out += rect(u + 0.2, v + 0.2, 3.6, 1.6, lit(color, between(rnd, -0.22, 0.16)));
  else for (let i = 0; i < w * h / 26; i++) out += poly(blob(rnd, rnd() * w, rnd() * h, between(rnd, 1, 4), between(rnd, 0.6, 2.6), 7), lit(color, between(rnd, -0.16, 0.12)), 'opacity="0.6"');
  return out;
}
function pane(rnd, u, v, w, h, wall) {               // a window, and how much is left of it
  let out = rect(u - 1, v - 1, w + 2, h + 2, lit(wall, 0.22)) + rect(u - 0.3, v - 0.3, w + 1, h + 1, lit(wall, -0.5)) + rect(u, v, w, h, '#0e1518');
  const glass = lit('#4f7c82', between(rnd, -0.45, 0.1)), left = rnd();
  if (left < 0.3) out += rect(u, v, w, h, glass) + poly([[u, v + h * 0.7], [u + w * 0.7, v], [u + w, v], [u, v + h]], '#a8c8c0', 'opacity="0.55"');
  else if (left < 0.72) out += poly([[u, v], [u + w * 0.6, v], [u + w * 0.35, v + h * 0.3], [u + w * 0.2, v + h * 0.65], [u, v + h * 0.8]], glass) + poly([[u + w, v + h], [u + w, v + h * 0.4], [u + w * 0.75, v + h * 0.7], [u + w * 0.4, v + h]], lit(glass, 0.2));
  else out += poly([[u, v + h], [u, v + h * 0.75], [u + w * 0.3, v + h * 0.88], [u + w * 0.6, v + h * 0.7], [u + w, v + h * 0.85], [u + w, v + h]], '#28221c');
  out += rect(u + w / 2 - 0.3, v, 0.6, h, lit(wall, -0.25)) + rect(u, v + h * 0.45, w, 0.5, lit(wall, -0.25));
  out += rect(u - 1.4, v + h + 0.4, w + 2.8, 1.3, lit(wall, 0.35)) + rect(u - 1.4, v + h + 1.7, w + 2.8, 0.8, lit(wall, -0.5));
  if (rnd() < 0.22) out += clump(rnd, u + w / 2, v + h, w * 0.55, h * 0.35, { size: 1.8 });
  return out;
}
function hole(rnd, u, v, r) {                         // knocked through, with bent bars sticking out
  const edge = blob(rnd, u, v, r, r * 0.8, 11, 0.35);
  let out = poly(edge.map(([x, y]) => [x + (x - u) * 0.22, y + (y - v) * 0.22]), '#a09884') + poly(edge, '#0c0f10');
  for (let i = 0; i < 4; i++) { const a = rnd() * 6.3; out += line([[u + Math.cos(a) * r, v + Math.sin(a) * r * 0.8], [u + Math.cos(a) * r * 0.4, v + Math.sin(a) * r * 0.3 + 0.8]], '#7a4426', 0.5); }
  return out;
}
const ragged = (rnd, w, from, to, wild) => {          // the broken top of a wall, from one height to another
  const list = [[0, from]]; for (let u = 0; u < w - 2;) { u = Math.min(w, u + between(rnd, 1.5, 6)); const v = from + (to - from) * u / w + between(rnd, -wild, wild); list.push([u, list[list.length - 1][1]], [u, v]); }
  list[list.length - 1] = [w, to]; return list;
};
function rubble(rnd, x, y, rx, n, colors = ['#4c4a46', '#6a665e', '#8a8474', '#a39c88', '#6a4434']) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = rnd() * 6.3, d = Math.sqrt(rnd()), px = x + Math.cos(a) * d * rx, py = y + Math.sin(a) * d * rx * 0.45 - (1 - d) * rx * 0.3, s = between(rnd, 0.8, 2.8), c = pick(rnd, colors);
    out += [py, poly([[px - s, py], [px, py + s * 0.6], [px, py - s * 0.4], [px - s * 0.9, py - s]], lit(c, 0.08)) + poly([[px, py + s * 0.6], [px + s, py], [px + s * 0.9, py - s], [px, py - s * 0.4]], lit(c, -0.4)) + poly([[px - s * 0.9, py - s], [px, py - s * 0.4], [px + s * 0.9, py - s], [px, py - s * 1.5]], lit(c, 0.3))][1];
  }
  return out;
}
const boxShadow = (a, b, h) => poly(hull([[0, 0], [-a, -a / 2], [b, -b / 2], [b - a, -(a + b) / 2]].flatMap(([x, y]) => [[x, y], [x + h * 0.5, y + h * 0.12]])), '#000');
const apron = (rnd, a, b, m = 7) => {                 // the sidewalk around it, broken into slabs
  const big = [[0, m], [-a - m * 2, -a / 2], [b - a, -(a + b) / 2 - m], [b + m * 2, -b / 2]];
  let out = poly(rough(rnd, big.map(([x, y]) => [x, y + 1.6]), 5, 0.6), '#2c2b28') + poly(rough(rnd, big, 5, 0.6), '#77736a');
  for (let u = 0; u < a + b; u += 9) for (const side of [0, 1]) {
    if (u > (side ? b : a) + m) continue;
    const s = side ? 1 : -1, x = s * u, y = -u / 2;
    out += line([[x, y], [x - s * -m * 0 + s * 0, y]], '#000', 0) + line([[x, y + 0.5], [x - s * m * 0.9, y + 0.5 + m * 0.45 + 0.4]], '#45423c', 0.6);
    if (rnd() < 0.6) out += grass(rnd, x - s * between(rnd, 1, 5), y + between(rnd, 2, 5), 3, 7);
  }
  return out;
};
const skirt = (rnd, a, b, thick = 1) => {             // growth along the foot of the walls
  let out = '';
  const list = [];
  for (let u = 0; u < a; u += 5) list.push([-u, -u / 2]); for (let u = 4; u < b; u += 5) list.push([u, -u / 2]);
  for (const [x, y] of list.sort((p, q) => p[1] - q[1])) { if (rnd() > 0.75 * thick) continue; const k = rnd(); out += k < 0.45 ? bush(rnd, x, y + 2, between(rnd, 3, 6), { size: 2 }) : k < 0.75 ? fern(rnd, x, y + 1.5, between(rnd, 4, 7)) : grass(rnd, x, y + 2, 6, 14); }
  return out;
};

function tower(seed, { a, b, h, wall, brick, floor = 15, win = 7, gap = 5, broken = 22 }) {      // its top floors are gone
  return () => {
    const rnd = random(seed), topL = ragged(rnd, a, broken * 0.2, broken * 0.75, 2.5), topR = ragged(rnd, b, broken * 0.75, broken * 0.05, 2.5), dark = lit(wall, -0.32);
    const side = (w, top, color, right) => {
      const cut = [...top, [w, h], [0, h]], n = Math.max(1, Math.floor((w - 3) / (win + gap))), pad = (w - n * (win + gap) + gap) / 2; let inside = masonry(rnd, w, h, color, brick);
      for (let v = h - floor; v > -floor; v -= floor) {
        inside += rect(0, v - 2.4, w, 2, lit(color, 0.2)) + rect(0, v - 0.4, w, 0.9, lit(color, -0.45));
        for (let i = 0; i < n; i++) inside += pane(rnd, pad + i * (win + gap), v + 3, win, floor - 7.5, color);
      }
      inside += hole(rnd, w * between(rnd, 0.25, 0.75), h * 0.5, between(rnd, 5, 7)) + grime(rnd, w, h, w / 3);
      if (!right) { inside += rect(w * 0.36, h - 12, 9, 12, '#17191a') + rect(w * 0.36 + 0.8, h - 11, 3.4, 11, '#3f2f22') + poly([[w * 0.36 - 1.5, h - 13.5], [w * 0.36 + 10.5, h - 13.5], [w * 0.36 + 11, h - 11.8], [w * 0.36 - 2, h - 11.8]], lit(color, 0.3)); }
      const at = u => { let v = top[0][1]; for (const [x, y] of top) if (x <= u) v = y; return v; };
      return clip(cut, inside) + line(top, lit(color, 0.42), 1.8) + line(top.map(([x, y]) => [x, y + 1.4]), lit(color, -0.4), 0.6) + ivy(rnd, w, h, { hang: right ? 0.95 : 0.8, climb: 0.6, thick: right ? 1.5 : 1.3, size: 2.3, top: at });
    };
    const deep = broken + 12, floorAt = h - deep;    // looking down into it: the far walls, and what's left of a floor
    let out = apron(rnd, a, b);
    out += group([1, -0.5, 0, 1, -a, -a / 2 - h], clip([...ragged(rnd, b, broken * 0.2, -3, 3), [b, deep], [0, deep]], masonry(rnd, b, deep, lit(wall, -0.42), brick) + pane(rnd, b * 0.2, 9, 7, 9, lit(wall, -0.4)) + pane(rnd, b * 0.6, 7, 7, 9, lit(wall, -0.4)) + ivy(rnd, b, deep, { hang: 0.8, climb: 0.7, thick: 1.1 })));
    out += group([1, 0.5, 0, 1, b - a, -(a + b) / 2 - h], clip([...ragged(rnd, a, -3, broken * 0.05, 3), [a, deep], [0, deep]], masonry(rnd, a, deep, lit(wall, -0.22), brick) + pane(rnd, a * 0.45, 9, 7, 9, lit(wall, -0.25)) + ivy(rnd, a, deep, { hang: 0.7, climb: 0.7 })));
    out += group(TOP(a, b, floorAt), rect(0, 0, a, b, '#3a372f') + Array.from({ length: 30 }, () => poly(blob(rnd, rnd() * a, rnd() * b, between(rnd, 2, 6), between(rnd, 2, 5)), pick(rnd, ['#2a2a24', '#4a463a', '#2c3a1e', '#35471f']), 'opacity="0.7"')).join(''));
    out += rubble(rnd, (b - a) / 2, -(a + b) / 4 - floorAt, a * 0.4, 26);
    out += tree(rnd, (b - a) / 2 + 4, -(a + b) / 4 - floorAt - 3, 13, 11) + [[-22, -2, 6], [22, -4, 6], [-12, 3, 8], [14, 5, 6], [-2, 9, 7]].map(([x, y, r]) => (r === 6 ? fern : bush)(rnd, (b - a) / 2 + x, -(a + b) / 4 - floorAt + y, r)).join('');
    out += group(LEFT(a, h), side(a, topL, wall, false)) + group(RIGHT(h), side(b, topR, dark, true));
    out += line([[0, -h + broken * 0.75], [0, 0]], lit(wall, 0.3), 0.7);
    return out + skirt(rnd, a, b);
  };
}
function shop(seed, { a, b, h, wall, sign, stripe }) {  // one floor, a flat roof gone to meadow, and a big front window
  return () => {
    const rnd = random(seed), dark = lit(wall, -0.34); let out = apron(rnd, a, b, 9);
    let front = masonry(rnd, a, h, wall, false);
    front += rect(4, 9, a - 8, h - 13, lit(wall, -0.5)) + rect(5, 10, a - 10, h - 15, '#10181a');
    for (let u = 5, w = (a - 10) / 6; u < a - 6; u += w) {
      const c = lit('#4f7c82', between(rnd, -0.5, 0.05)), k = rnd();
      if (k < 0.4) front += rect(u, 10, w, h - 15, c) + poly([[u, 10 + (h - 15) * 0.8], [u + w, 12], [u + w, 16], [u, h - 5]], '#b4d0c6', 'opacity="0.5"');
      else if (k < 0.8) front += poly([[u, 10], [u + w, 10], [u + w * 0.7, 15], [u + w * 0.4, 13], [u, 19]], c) + poly([[u, h - 5], [u + w, h - 5], [u + w, h - 10], [u + w * 0.5, h - 6.5]], lit(c, 0.2));
      front += rect(u - 0.5, 10, 1, h - 15, '#8c887a');
    }
    front += rect(0, h - 4, a, 4, lit(wall, -0.2)) + rect(0, h - 4, a, 0.7, lit(wall, 0.3)) + grime(rnd, a, h, a / 4);
    out += group(LEFT(a, h), front);
    // an awning, mostly rags
    for (let u = 2, i = 0; u < a - 4; u += 5, i++) if (rnd() < 0.82) { const drop = between(rnd, 6, 10), p = (q, v, o) => { const x = -a + q; return [x - o, -a / 2 - h + q / 2 + v + o / 2]; }; out += poly([p(u, 6, 0), p(u + 5, 6, 0), p(u + 5, drop, 6), p(u + 2.5, drop + between(rnd, 0, 3), 6), p(u, drop, 6)], i % 2 ? '#c8bca0' : stripe) + line([p(u, 6, 0), p(u, drop, 6)], '#2a1c18', 0.3); }
    const n = Math.floor((b - 6) / 13); let wing = masonry(rnd, b, h, dark, true);
    for (let i = 0; i < n; i++) wing += pane(rnd, 5 + i * 13, 10, 8, 8, dark);
    out += group(RIGHT(h), wing + hole(rnd, b * 0.7, h * 0.62, 6) + grime(rnd, b, h, b / 3));
    out += group(TOP(a, b, h), rect(0, 0, a, b, '#4a473c') + rect(1.5, 1.5, a - 3, b - 3, '#2c3322') + Array.from({ length: 46 }, () => poly(blob(rnd, between(rnd, 5, a - 5), between(rnd, 5, b - 5), between(rnd, 2, 6), between(rnd, 2, 6)), pick(rnd, ['#273319', '#33431f', '#474834', '#3f5224', '#24281e']), 'opacity="0.8"')).join('') + poly(blob(rnd, a * 0.32, b * 0.6, 8, 8, 11, 0.35), '#8f8874') + poly(blob(rnd, a * 0.32, b * 0.6, 6.8, 6.8, 11, 0.35), '#0b0e0f'));
    out += line([[-a, -a / 2 - h], [0, -h], [b, -b / 2 - h]], lit(wall, 0.4), 1.5);
    const roof = (u, v) => [-a + u + v, -a / 2 - h + u / 2 - v / 2], grown = [];
    for (let i = 0; i < 26; i++) { const u = between(rnd, 5, a - 5), v = between(rnd, 5, b - 5); if (Math.hypot(u - a * 0.32, v - b * 0.6) > 10 && !(u > a * 0.55 && v > b * 0.45)) grown.push(roof(u, v)); }
    for (const [x, y] of grown.sort((p, q) => p[1] - q[1])) { const k = rnd(); out += k < 0.35 ? fern(rnd, x, y, between(rnd, 4, 7)) : k < 0.6 ? bush(rnd, x, y, between(rnd, 3, 6), { size: 2 }) : grass(rnd, x, y, 6, 14, rnd() < 0.3 ? DRY : GREENS); }
    const unit = roof(a * 0.75, b * 0.72);           // the rusted fan box on the roof
    out += group([1, 0, 0, 1, ...unit], poly([[0, 0], [-9, -4.5], [-9, -12], [0, -7.5]], '#8d8a7c') + poly([[0, 0], [9, -4.5], [9, -12], [0, -7.5]], '#54544c') + poly([[-9, -12], [0, -7.5], [9, -12], [0, -16.5]], '#a8a492') + oval(0, -12, 5.4, 2.8, '#1c2020') + line([[-4, -13], [4, -11]], '#7a786c', 0.8) + line([[-4, -11], [4, -13]], '#7a786c', 0.8) + Array.from({ length: 5 }, (_, i) => line([[1.5, -1.8 - i * 1.3], [7.5, -4.8 - i * 1.3]], '#2a2c28', 0.5)).join('') + poly([[-7, -8], [-4, -7], [-5, -3]], '#8a4a28', 'opacity="0.8"'));
    // the sign, hanging on by one end
    const long = a * 0.62, sx = -a * 0.82, sy = -a * 0.41 - h - 3;
    out += group([0.98, 0.4, -0.06, 1, sx, sy], rect(-1, -6.4, long + 2, 12.4, '#20201e') + rect(0, -5.4, long, 10.4, '#d8cfae') + rect(0, 3.4, long, 1.6, stripe) + `<text x="${f(long / 2)}" y="2.6" font-family="Impact, Arial Black, sans-serif" font-size="9.5" letter-spacing="1" text-anchor="middle" fill="${stripe}">${sign}</text>` + grime(rnd, long, 9, 6) + group([1, 0, 0, 1, 0, -6], ivy(rnd, long, 11, { hang: 0.35, climb: 0, thick: 0.6, size: 1.8 })));
    out += group(LEFT(a, h), ivy(rnd, a, h, { hang: 0.35, climb: 0.35, thick: 0.8 })) + group(RIGHT(h), ivy(rnd, b, h, { hang: 1, climb: 0.7, thick: 1.6 }));
    return out + skirt(rnd, a, b, 0.7);
  };
}

// ---- cars ----
// A side view, [along, up], pushed sideways to make a solid. flip: which way it points
function car(seed, { side, wide, paint, windows, wheels, flip, r = 3 }) {
  return () => {
    const rnd = random(seed), long = Math.max(...side.map(p => p[0])), P = (x, y, z) => flip ? iso(y - wide / 2, x - long / 2, z) : iso(x - long / 2, y - wide / 2, z), rust = '#7c4526';
    let out = '';
    const quad = (x0, z0, x1, z1, y0, y1) => [P(x0, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z0)];
    side.slice(0, -1).forEach(([x0, z0], i) => {
      const [x1, z1] = side[i + 1], slope = (z1 - z0) / Math.max(0.1, Math.hypot(x1 - x0, z1 - z0));
      if (slope > 0.9) return;                       // the far end
      const c = lit(paint, slope < -0.9 ? -0.35 : 0.22 - slope * -0.12), glass = windows.some(([w0, w1]) => x0 >= w0 && x1 <= w1);
      out += poly(quad(x0, z0, x1, z1, 0, wide), c);
      if (glass) out += poly(quad(x0 + (x1 - x0) * 0.12, z0 + (z1 - z0) * 0.12, x0 + (x1 - x0) * 0.9, z0 + (z1 - z0) * 0.9, wide * 0.1, wide * 0.9), '#16211f') + poly([P(x0 + (x1 - x0) * 0.2, wide * 0.2, z0 + (z1 - z0) * 0.2), P(x0 + (x1 - x0) * 0.8, wide * 0.25, z0 + (z1 - z0) * 0.8), P(x0 + (x1 - x0) * 0.4, wide * 0.6, z0 + (z1 - z0) * 0.4)], '#7fa09a');
      for (let k = 0; k < 5; k++) { const u = rnd(), y = rnd() * wide, [x, yy] = P(x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * u); if (!glass) out += poly(blob(rnd, x, yy, between(rnd, 0.8, 2.6), between(rnd, 0.5, 1.5), 8, 0.4), pick(rnd, [rust, '#5a3220', '#94582e']), 'opacity="0.85"'); }
    });
    const near = lit(paint, flip ? 0 : -0.25), wall = (x, z) => P(x, wide, z);
    out += poly([...side.map(([x, z]) => wall(x, z))], flip ? lit(paint, -0.3) : near);
    for (const [x0, x1, z0, z1] of windows.filter(w => w.length > 2)) out += poly([wall(x0, z0), wall(x1, z0), wall(x1 - 0.6, z1), wall(x0 + 0.6, z1)], '#121a1a') + poly([wall(x0 + 0.5, z0 + 0.4), wall(x0 + (x1 - x0) * 0.5, z1 - 0.4), wall(x0 + 0.8, z1 - 0.4)], '#7fa09a');
    for (let k = 0; k < long / 1.6; k++) { const [x, y] = wall(rnd() * long, between(rnd, 2, 7)); out += poly(blob(rnd, x, y, between(rnd, 0.8, 2.4), between(rnd, 0.6, 1.4), 8, 0.4), pick(rnd, [rust, '#4e2c1c', '#94582e']), 'opacity="0.6"'); }
    out += line([wall(1, 3), wall(long - 1, 3)], lit(paint, -0.6), 0.4);
    for (const x of wheels) { const [wx, wy] = wall(x, r - 0.6), s = flip ? -0.5 : 0.5; out += group([1, s, 0, 1, wx, wy], oval(0, 0, r, r, '#111214') + oval(0, 0, r * 0.6, r * 0.6, '#6a5a4c') + oval(0, 0, r * 0.3, r * 0.3, '#2c241e')); }
    for (const y of [0.18, 0.82]) { const [x, yy] = P(long, wide * y, 4.4); out += oval(x, yy, 0.9, 0.9, '#d8d0a8'); }
    // Green gets in everywhere, and trails down the side
    for (let i = 0; i < long / 9; i++) { let x = between(rnd, 2, long - 2), z = Math.max(...side.map(p => p[1])) - 1; const top = z; for (; z > 1; z -= 1.1) { x += between(rnd, -0.6, 0.6); if (rnd() < 0.05) break; const [px, py] = wall(Math.max(1, Math.min(long - 1, x)), z); if (top < 13 && z > 8) continue; out += leaf(px + 0.5, py + 0.7, 2.4, 1.1, 1.6, '#0b1610') + leaf(px, py, between(rnd, 1.7, 2.6), 1.1, rnd() * 3.1, ramp(GREENS, between(rnd, 0.3, 0.75))); } }
    for (let i = 0; i < long / 3.2; i++) { const x = rnd() * long, z = (() => { for (let k = 0; k < side.length - 1; k++) if (x >= side[k][0] && x < side[k + 1][0]) return side[k][1]; return 6; })(), [px, py] = P(x, rnd() * wide * 0.8, z); out += rnd() < 0.6 ? clump(rnd, px, py, between(rnd, 2.4, 4.4), between(rnd, 1.6, 2.8), { size: 1.9 }) : fern(rnd, px, py, between(rnd, 3, 5)); }
    for (let i = 0; i < long / 3; i++) { const [x, y] = wall(rnd() * long, 0); out += grass(rnd, x, y + 1.5, between(rnd, 4, 7), 9); }
    return out;
  };
}
const SEDAN = { side: [[0, 1.5], [0, 7], [6, 7.6], [10, 12], [20, 12], [25, 7.4], [33, 6.4], [33, 1.5]], windows: [[6, 10], [20, 25], [8.6, 14.6, 7.6, 11.3], [15.4, 21.4, 7.6, 11.3]], wheels: [6.5, 26.5], wide: 14 };
const BUS = { side: [[0, 2], [0, 19], [1, 20], [61, 20], [62, 19], [64, 7], [64, 2]], windows: [[62, 64], ...Array.from({ length: 8 }, (_, i) => [3 + i * 7, 9 + i * 7, 11, 17.5])], wheels: [12, 52], wide: 17, r: 3.8 };
const carShadow = (long, wide, h, flip) => () => poly(hull([[0, 0], [long, 0], [0, wide], [long, wide]].map(([x, y]) => flip ? iso(y - wide / 2, x - long / 2) : iso(x - long / 2, y - wide / 2)).flatMap(([x, y]) => [[x, y], [x + h * 0.5, y + h * 0.12]])), '#000');

// ---- by the road ----
function lamp() {
  const rnd = random('lamp'); let out = oval(0, 0, 3.4, 1.7, '#3a3a36') + line([[0, 0], [0.5, -30], [2, -44], [6, -50], [13, -51]], '#2c302e', 2.2) + line([[-0.5, 0], [0, -30], [1.5, -44], [5.6, -50.4], [13, -51.6]], '#8b9086', 0.8);
  out += poly([[11, -53], [19, -51.6], [18.4, -49], [11, -50]], '#5c625c') + poly([[12, -50], [18, -49], [16, -47.6], [13, -48.2]], '#c8c49a');
  let x = 0; for (let y = 0; y > -47; y -= 1.3) { x = Math.sin(y * 0.55) * 1.6; for (let i = 0; i < 2; i++) out += leaf(x + (y < -40 ? (-40 - y) * 0.7 : 0), y, between(rnd, 1.6, 3), 1.2, rnd() * 6.3, ramp(GREENS, between(rnd, 0.3, 0.8))); }
  for (let i = 0; i < 3; i++) { const u = 5 + i * 3.6; out += line([[u, -50], [u + 0.5, -50 + between(rnd, 6, 14)]], '#4a6a24', 0.5) + leaf(u, -44, 2.2, 1, 1.4, '#6c9430'); }
  return out + grass(rnd, -1, 1, 6, 12) + fern(rnd, 2, 1, 5);
}
function signal() {                                   // a traffic light, leaning
  const rnd = random('signal'); let out = line([[0, 0], [3, -34]], '#2a2c28', 2.4) + line([[-0.5, 0], [2.4, -34]], '#a08c3c', 1);
  out += group([0.99, 0.1, -0.1, 0.99, 3, -34], rect(-4, -14, 8, 17, '#26261f') + rect(-4, -14, 1.4, 17, '#c0a23c') + rect(-4, -14, 8, 1.2, '#d8bc50') + ['#a83a2c', '#6a5a20', '#234a30'].map((c, i) => oval(0.6, -10.6 + i * 5, 2, 2, '#0c0d0c') + oval(0.6, -10.6 + i * 5, 1.6, 1.6, c) + oval(0, -11.2 + i * 5, 0.5, 0.5, '#e8d8b0')).join(''));
  for (let y = 0; y > -36; y -= 1.4) out += leaf(-y * 0.09 + Math.sin(y * 0.6) * 1.7, y, between(rnd, 1.8, 3), 1.2, rnd() * 6.3, ramp(GREENS, between(rnd, 0.3, 0.8)));
  return out + clump(rnd, 3, -47, 5, 3) + bush(rnd, 0, 2, 5, { size: 2 });
}
const decal = (w, h, draw) => ({ w, h, ox: w / 2, oy: h / 2, flat: true, art: draw });
const stripes = flip => () => {                       // worn yellow lines down the middle of the road
  const rnd = random('stripe' + flip), s = flip ? -1 : 1;
  return [-1, 1].map(k => { const x = k * 1.6 * -s, y = k * 1.6; return poly(rough(rnd, [[-16 + x, -8 * s + y - 0.7], [16 + x, 8 * s + y - 0.7], [16 + x, 8 * s + y + 0.7], [-16 + x, -8 * s + y + 0.7]], 3, 0.45), '#a08a3c') + Array.from({ length: 9 }, () => { const u = between(rnd, -15, 15); return poly(blob(rnd, u + x, u / 2 * s + y, between(rnd, 0.5, 1.8), 0.9, 7, 0.4), '#4d4c4a'); }).join(''); }).join('');
};
const crossing = flip => () => { const rnd = random('cross' + flip), s = flip ? -1 : 1; let out = ''; for (let i = -3; i <= 3; i++) { const x = i * 11 * s * -1, y = i * 5.5; out += poly(rough(rnd, [[x - 9, y - 4.5 * s - 1.8], [x + 9, y + 4.5 * s - 1.8], [x + 9, y + 4.5 * s + 1.8], [x - 9, y - 4.5 * s + 1.8]], 3, 0.6), '#96938a') + Array.from({ length: 8 }, () => { const u = between(rnd, -9, 9); return poly(blob(rnd, x + u, y + u / 2 * s, between(rnd, 0.6, 2.2), 1.1, 7, 0.4), '#4d4c4a'); }).join(''); } return out; };
const crack = n => () => { const rnd = random('crack' + n); let out = ''; const run = (x, y, a, long, w) => { const p = [[x, y]]; for (let i = 0; i < long; i++) { a += between(rnd, -0.6, 0.6); x += Math.cos(a) * 3; y += Math.sin(a) * 2; p.push([x, y]); if (w > 0.8 && rnd() < 0.35) run(x, y, a + pick(rnd, [-1, 1]), long / 2, w * 0.6); } out += line(p.map(([u, v]) => [u + 0.5, v + 0.8]), '#716d63', w) + line(p, '#18191c', w); p.forEach(([u, v]) => { if (rnd() < 0.45) out += grass(rnd, u, v, 3.4, 6); }); }; run(-24, between(rnd, -6, 6), 0.1, 15, 1.7); return out; };
const vines = n => () => { const rnd = random('vines' + n); let out = ''; for (let s = 0; s < 9; s++) { let x = between(rnd, -4, 4), y = between(rnd, -2, 2), a = s / 9 * 6.3; const p = [[x, y]]; let leaves = ''; for (let i = 0; i < 11; i++) { a += between(rnd, -0.4, 0.4); x += Math.cos(a) * 2.3; y += Math.sin(a) * 1.4; p.push([x, y]); for (let k = 0; k < 2; k++) { const q = rnd() * 6.3; leaves += leaf(x + 0.5, y + 0.8, 2.6, 1.2, q, '#14180f') + leaf(x, y, between(rnd, 1.8, 3), 1.2, q, ramp(GREENS, between(rnd, 0.3, 0.75))); } } out += line(p, '#3a3018', 0.6) + leaves; } return out; };
const manhole = () => oval(0, 0.6, 7, 3.7, '#232326') + oval(0, 0, 6.6, 3.4, '#5c5650') + oval(0, 0, 5.4, 2.7, '#3a3836') + Array.from({ length: 5 }, (_, i) => line([[-4, -1.6 + i * 0.8], [4, -1.6 + i * 0.8]], '#6e675c', 0.35)).join('') + grass(random('manhole'), 5.5, 2.6, 4, 10);

const pictures = [];
const add = (id, box, art, shadow, block) => pictures.push({ id, sheet: 'city', ...box, art, shadow, block });
const building = (id, make, a, b, h, over) => add(id, { w: a + b + 40 + Math.ceil(h * 0.5), h: Math.ceil((a + b) / 2 + h + over + 16), ox: a + 20, oy: Math.ceil((a + b) / 2 + h + over) }, make, () => boxShadow(a, b, h), { a, b });
building('office', tower('office', { a: 60, b: 52, h: 84, wall: '#9a9484' }), 60, 52, 84, 6);
building('flats', tower('flats', { a: 48, b: 68, h: 66, wall: '#94563c', brick: true, floor: 16, win: 6, gap: 6, broken: 16 }), 48, 68, 66, 10);
building('mart', shop('mart', { a: 76, b: 52, h: 28, wall: '#a89c80', sign: 'MART', stripe: '#a03a30' }), 76, 52, 28, 14);
building('diner', shop('diner', { a: 56, b: 60, h: 27, wall: '#7f9690', sign: 'EATS', stripe: '#2f6a78' }), 56, 60, 27, 14);
for (const flip of [false, true]) {
  const s = flip ? '-2' : '-1', C = (n, paint) => add('car' + n + s, { w: 72, h: 52, ox: 34, oy: 32 }, car('car' + n + s, { ...SEDAN, paint, flip }), carShadow(33, 14, 9, flip), { car: [33, 14, flip] });
  C('a', '#5f7f8c'); C('b', '#a08a5c'); add('bus' + s, { w: 112, h: 84, ox: 50, oy: 54 }, car('bus' + s, { ...BUS, paint: '#c09a34', flip }), carShadow(64, 17, 18, flip), { car: [64, 17, flip] });
}
const treeShadow = (r, high) => () => oval(high * 0.55 + 3, high * 0.1 + 1, r * 1.05, r * 0.5, '#000');
add('tree1', { w: 78, h: 82, ox: 34, oy: 72 }, () => tree(random('tree1'), 0, 0, 27, 25), treeShadow(24, 25), { r: 7 });
add('tree2', { w: 66, h: 72, ox: 29, oy: 63 }, () => tree(random('tree2'), 0, 0, 22, 22, JUNGLE), treeShadow(20, 22), { r: 6 });
add('tree3', { w: 56, h: 60, ox: 24, oy: 51 }, () => tree(random('tree3'), 0, 0, 18, 17), treeShadow(16, 17), { r: 6 });
for (const n of [1, 2, 3]) add('bush' + n, { w: 34, h: 30, ox: 15, oy: 21 }, () => { const rnd = random('bush' + n); return (n === 3 ? fern(rnd, -5, -1, 9) + bush(rnd, 4, 1, 7, { greens: JUNGLE }) : bush(rnd, 0, 0, 8 + n, { greens: n === 2 ? JUNGLE : GREENS })) + grass(rnd, -6, 2, 6, 10); }, () => oval(3, 0, 12, 5, '#000'), { r: 6 });
for (const n of [1, 2]) add('fern' + n, { w: 32, h: 26, ox: 16, oy: 16 }, () => { const rnd = random('fern' + n); return fern(rnd, 0, 0, 9 + n * 1.5) + (n === 2 ? fern(rnd, 6, 4, 6, GREENS) : ''); }, () => oval(2, 1, 9, 4, '#000'));
for (const n of [1, 2]) add('rubble' + n, { w: 52, h: 36, ox: 24, oy: 24 }, () => { const rnd = random('rubble' + n); return rubble(rnd, 0, 0, 16 + n * 2, 60) + line([[-6, -5], [-10, -13], [-8, -17]], '#7a4426', 0.8) + line([[4, -6], [7, -15]], '#6a3a22', 0.8) + clump(rnd, 7, -2, 6, 4) + fern(rnd, -11, 3, 6) + grass(rnd, 2, 6, 6, 14); }, () => oval(3, 1, 19, 8, '#000'), { r: 11 });
add('lamp', { w: 44, h: 68, ox: 12, oy: 58 }, lamp, () => line([[0, 0], [22, 6]], '#000', 1.6), { r: 3 });
add('signal', { w: 40, h: 64, ox: 14, oy: 56 }, signal, () => line([[0, 0], [20, 5]], '#000', 2) + oval(21, 5, 6, 3, '#000'), { r: 3 });
const flat = (id, d) => pictures.push({ id, sheet: 'city', ...d });
flat('stripe-1', decal(40, 26, stripes(false))); flat('stripe-2', decal(40, 26, stripes(true)));
flat('crossing-1', decal(90, 54, crossing(false))); flat('crossing-2', decal(90, 54, crossing(true)));
for (const n of [1, 2, 3]) flat('crack' + n, decal(76, 50, crack(n)));
for (const n of [1, 2, 3]) flat('vines' + n, decal(70, 46, vines(n)));
flat('manhole', decal(22, 16, manhole));
module.exports = pictures;
