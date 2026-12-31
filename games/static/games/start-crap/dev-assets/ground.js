'use strict';
// The ground: cracked road, and undergrowth creeping over it. 32 x 32 tiles that join on every side.
//
// Each tile is named for which of its corners are grown over: road-0110 is upper left, upper right, lower left, lower right.
// Plants near an edge are the same in every tile, and only their place along that edge decides whether they're there.
// So a leaf that's cut off by the edge of one tile always carries on in the next.
const { random, between, pick, ramp, line, rect, oval, poly, blob } = require('./lib');
const { GREENS, DRY, leaf, grass, clump } = require('./plants');
const T = 32, EDGE = 7, MUTED = ['#141e12', '#1e3014', '#2c421c', '#3d5626', '#526b30', '#6c803c'];      // duller than the plants, so what stands on it shows

function wrap(list, draw) {                          // draw each thing again on the far side, wherever it might hang over
  const all = [];
  for (const p of list) for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) { const x = p.x + dx, y = p.y + dy; if (x > -EDGE && x < T + EDGE && y > -EDGE && y < T + EDGE) all.push({ ...p, x, y }); }
  return all.sort((a, b) => a.y - b.y || a.x - b.x).map(draw).join('');
}
const spread = (rnd, n, kind) => Array.from({ length: n }, (_, i) => ({ x: rnd() * T, y: rnd() * T, id: kind + i }));
const nearEdge = p => p.x < EDGE || p.x > T - EDGE || p.y < EDGE || p.y > T - EDGE;

function road(variant) {
  const rnd = random('road'), inside = random('road' + variant);
  let out = rect(-1, -1, T + 2, T + 2, '#4d4c4a');
  out += wrap(spread(rnd, 260, 'grit'), p => { const q = random(p.id); return oval(p.x, p.y, between(q, 0.25, 0.8), between(q, 0.2, 0.6), ramp(['#33343a', '#46464a', '#5c5a55', '#757064'], q()), 'opacity="0.8"'); });
  for (let i = 0; i < 5; i++) out += poly(blob(inside, between(inside, 9, 23), between(inside, 9, 23), between(inside, 3, 8), between(inside, 2, 5)), pick(inside, ['#3c3c40', '#5a5852', '#444347']), 'opacity="0.35"');
  for (let i = 0; i < 1 + variant % 3; i++) {        // cracks, with a bright lip on the far side
    let x = between(inside, 8, 24), y = between(inside, 8, 24), a = inside() * 6.3; const path = [[x, y]];
    for (let k = 0; k < 7; k++) { a += between(inside, -0.8, 0.8); x += Math.cos(a) * 2.6; y += Math.sin(a) * 1.8; if (x < 1 || x > 31 || y < 1 || y > 31) break; path.push([x, y]); }
    out += line(path.map(([u, v]) => [u + 0.4, v + 0.6]), '#6e6b62', 0.6) + line(path, '#1f2024', 0.8);
    if (inside() < 0.6) out += path.slice(1, 4).map(([u, v]) => grass(inside, u, v, 2.4, 4)).join('');
  }
  return out;
}

function tile(corners, variant) {
  const full = corners.every(Boolean), here = (x, y) => {
    const snap = n => Math.max(0, Math.min(1, n < EDGE ? 0 : n > T - EDGE ? 1 : n / T)), u = snap(x), v = snap(y), [a, b, c, d] = corners;
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  };
  // Same everywhere near the edges, different inside
  const mixIn = (n, kind) => [...spread(random(kind + 'edge'), n, kind).filter(nearEdge), ...spread(random(kind + variant), n, kind + variant).filter(p => !nearEdge(p))];
  const grown = p => full || here(p.x, p.y) > 0.42 + random(p.id + 'limit')() * 0.16;
  let out = road(variant);
  if (corners.some(Boolean)) {
    if (full) out += rect(-1, -1, T + 2, T + 2, '#1d2c14');
    const soil = mixIn(150, 'soil');
    out += wrap(soil, p => { if (!grown(p)) return ''; const q = random(p.id); return oval(p.x, p.y + 0.8, between(q, 2.6, 4), between(q, 1.8, 2.8), '#1a1d14'); });
    out += wrap(soil, p => { if (!grown(p)) return ''; const q = random(p.id); return oval(p.x, p.y, between(q, 2.4, 3.8), between(q, 1.6, 2.6), ramp(['#1c2a14', '#24351a', '#31401e', '#3a3a20'], q())); });
    out += wrap(mixIn(120, 'plant'), p => {
      if (!grown(p)) return '';
      const q = random(p.id), kind = q(), tone = between(q, -0.08, 0.06);
      if (kind < 0.55) return grass(q, p.x, p.y, between(q, 2.4, 4), 6, MUTED);
      if (kind < 0.6) return grass(q, p.x, p.y, between(q, 3, 4.5), 6, DRY.slice(0, 6));
      if (kind < 0.97) return Array.from({ length: 6 }, (_, i) => leaf(p.x, p.y, between(q, 1.6, 2.6), 0.9, i / 6 * 6.3 + q(), ramp(MUTED, between(q, 0.25, 0.65) + tone))).join('');
      const petal = pick(q, ['#c8b860', '#b8a8c8', '#c0c4b0']);
      return oval(p.x, p.y, 0.7, 0.6, petal) + oval(p.x + 1.8, p.y + 0.7, 0.55, 0.5, petal);
    });
  }
  return out;
}

const pictures = [];
for (let n = 0; n < 16; n++) {
  const corners = [8, 4, 2, 1].map(bit => n & bit ? 1 : 0), many = n === 0 || n === 15 ? 4 : 2;
  for (let v = 0; v < many; v++) pictures.push({ id: `ground-${corners.join('')}-${v}`, sheet: 'ground', w: T, h: T, ox: 0, oy: 0, art: () => tile(corners, v) });
}
module.exports = pictures;
