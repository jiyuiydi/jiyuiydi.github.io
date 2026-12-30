'use strict';
// Everything that has grown back.
const { between, pick, ramp, poly, line, oval, f, mix } = require('./lib');

const GREENS = ['#0d1a10', '#17300f', '#274a18', '#3d6a20', '#5c8a2a', '#86ab38', '#b4c95a'];
const JUNGLE = ['#0a1814', '#10281c', '#1b4326', '#2b6030', '#47803a', '#70a048', '#a0c468'];
const DRY = ['#241c10', '#40321a', '#645026', '#8a7236', '#ae964c', '#ccb668', '#e2d28c'];

function leaf(x, y, long, wide, angle, color) {      // two halves, one catching the light
  const c = Math.cos(angle), s = Math.sin(angle), at = (u, v) => f(x + u * c - v * s) + ' ' + f(y + u * s + v * c), up = c > 0 ? -1 : 1;
  const half = (side, fill) => `<path d="M${at(0, 0)}Q${at(long * 0.45, wide * side)} ${at(long, 0)}Z" fill="${fill}"/>`;
  return half(-up, mix(color, '#081208', 0.28)) + half(up, color);
}
function blade(x, y, long, angle, color, w = 0.55) {
  const c = Math.cos(angle), s = Math.sin(angle), droop = long * 0.3;
  return `<path d="M${f(x - w)} ${f(y)}Q${f(x + c * long * 0.5 - w * 0.6)} ${f(y + s * long * 0.7)} ${f(x + c * long)} ${f(y + s * long + droop * Math.abs(c))}Q${f(x + c * long * 0.5 + w)} ${f(y + s * long * 0.6)} ${f(x + w)} ${f(y)}Z" fill="${color}"/>`;
}
// A mass of leaves, round like a ball: dark underneath, bright at the upper left
function clump(rnd, x, y, rx, ry, { size = 2.4, greens = GREENS, thick = 1, light = 0, deep = 1 } = {}) {
  const n = Math.round(rx * ry * 2.6 * thick / size), leaves = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()), nx = Math.cos(a) * d, ny = Math.sin(a) * d, high = Math.sqrt(1 - d * d);
    const shade = 0.28 + high * 0.3 - (nx * 0.5 + ny * 0.8) * 0.3 * deep + between(rnd, -0.12, 0.12) + light;
    leaves.push([shade + between(rnd, -0.1, 0.1), leaf(x + nx * rx, y + ny * ry, size * between(rnd, 0.8, 1.4), size * 0.5, a + between(rnd, -0.8, 0.8), ramp(greens, shade))]);
  }
  leaves.sort((p, q) => p[0] - q[0]);
  return oval(x, y + ry * 0.08, rx * 0.95, ry * 0.95, greens[0]) + leaves.map(l => l[1]).join('');
}
function bush(rnd, x, y, r, options) {               // stands on (x, y)
  const parts = Array.from({ length: 5 }, () => [x + between(rnd, -0.6, 0.6) * r, y - r * between(rnd, 0.25, 0.75)]).sort((a, b) => a[1] - b[1]);
  return parts.map(([bx, by], i) => clump(rnd, bx, by, r * between(rnd, 0.5, 0.7), r * between(rnd, 0.42, 0.58), { light: 0.08 - i * 0.03, ...options })).join('');
}
function fern(rnd, x, y, r, greens = JUNGLE) {
  const fronds = Array.from({ length: 11 }, (_, i) => i / 11 * Math.PI * 2 + between(rnd, -0.2, 0.2)).sort((a, b) => Math.sin(a) - Math.sin(b));
  return oval(x, y, r * 0.5, r * 0.3, greens[0]) + fronds.map(a => {
    const long = r * between(rnd, 0.8, 1.1), color = ramp(greens, 0.5 - Math.cos(a) * 0.12 - Math.sin(a) * 0.14 + between(rnd, -0.08, 0.1));
    let out = '', px = x, py = y - 1;
    for (let k = 1; k <= 9; k++) {
      const t = k / 9, qx = x + Math.cos(a) * long * t, qy = y - 1 + Math.sin(a) * long * 0.62 * t - Math.sin(t * Math.PI * 0.8) * r * 0.42, w = r * 0.3 * Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI * 0.93), way = Math.atan2(qy - py, qx - px);
      for (const side of [-1, 1]) out += leaf(qx, qy, w + 0.4, w * 0.35, way + side * 1.05, side < 0 ? color : mix(color, greens[0], 0.3));
      out += line([[px, py], [qx, qy]], mix(color, '#d8e0a0', 0.3), 0.25); px = qx; py = qy;
    }
    return out;
  }).join('');
}
function grass(rnd, x, y, long, n, greens = GREENS) {
  return Array.from({ length: n }, () => blade(x + between(rnd, -1.6, 1.6), y + between(rnd, -0.5, 0.5), long * between(rnd, 0.6, 1.1), -Math.PI / 2 + between(rnd, -0.95, 0.95), ramp(greens, between(rnd, 0.35, 0.8)), 0.4)).join('');
}
// Ivy on something flat, w across and h down. It hangs from the top, and climbs from the bottom. reach: how far, 0 to 1
function ivy(rnd, w, h, { hang = 0.7, climb = 0.4, thick = 1, size = 2, greens = GREENS, top = () => 0 } = {}) {
  const under = [], over = [];
  const strand = (u, v, way, far) => {
    const path = [[u, v]];
    for (let gone = 0; gone < far;) {
      const step = between(rnd, 1, 1.8); gone += step; u += between(rnd, -0.8, 0.8); v += way * step;
      if (u < -1 || u > w + 1 || v > h + 1) break;
      path.push([u, v]);
      const thin = 1 - gone / far * 0.5;
      for (let i = 0; i < 2; i++) {
        const a = Math.PI / 2 + between(rnd, -1.5, 1.5), s = size * thin * between(rnd, 0.7, 1.3), du = u + between(rnd, -1.6, 1.6);
        under.push(leaf(du + 0.8, v + 1, s * 1.1, s * 0.6, a, '#0b1610'));
        over.push([rnd(), leaf(du, v, s, s * 0.55, a, ramp(greens, between(rnd, 0.3, 0.82) - (u / w) * 0.06))]);
      }
    }
    return line(path, '#2c2a18', 0.4);
  };
  let stems = '';
  const n = w * 0.42 * thick;
  // Uneven on purpose: some stretches are curtains, others nearly bare
  const wave = [between(rnd, 0, 6), between(rnd, 0, 6)], much = u => Math.max(0.12, 0.55 + 0.45 * Math.sin(u * 0.16 + wave[0]) + 0.25 * Math.sin(u * 0.41 + wave[1]));
  for (let i = 0; i < n; i++) { const u = rnd() * w; stems += strand(u, top(u) - 1, 1, h * hang * much(u) * between(rnd, 0.3, 1.1)); }
  for (let i = 0; i < n * 0.8; i++) { const u = rnd() * w; stems += strand(u, h, -1, h * climb * much(w - u) * between(rnd, 0.3, 1.1)); }
  over.sort((a, b) => a[0] - b[0]);
  return under.join('') + stems + over.map(l => l[1]).join('');
}
function tree(rnd, x, y, r, high, greens = GREENS) { // a trunk with roots, and a crown of clumps
  const bark = ['#1c1510', '#33261a', '#4c3a26', '#6a5236', '#8a7050'], w = r * 0.13; let out = '';
  for (let i = -2; i <= 2; i++) out += poly([[x + i * w * 0.4 - 0.8, y - 5], [x + i * w * 1.5, y + 1.5 - Math.abs(i) * 0.7], [x + i * w * 0.4 + 0.8, y - 5]], ramp(bark, 0.4 - i * 0.1));
  for (let i = 0; i < 9; i++) { const t = i / 8, u = x - w + t * w * 2; out += line([[u, y], [u * 0.8 + x * 0.2, y - high * 0.5], [u + (t - 0.5) * r * 0.7, y - high]], ramp(bark, 0.85 - t * 0.8 + between(rnd, -0.1, 0.1)), w * 0.34); }
  const clumps = [];
  for (let i = 0; i < 13; i++) { const a = i * 2.4, d = Math.sqrt(i / 13) * 0.68; clumps.push([x + Math.cos(a) * d * r, y - high - r * 0.35 + Math.sin(a) * d * r * 0.72]); }
  clumps.sort((a, b) => a[1] - b[1]);
  // back ones first, so the front ones sit on top. brighter toward the light
  out += clumps.map(([cx, cy]) => clump(rnd, cx, cy, r * between(rnd, 0.36, 0.46), r * between(rnd, 0.28, 0.36), { size: 2.6, greens, deep: 1.9, light: -0.06 - ((cx - x) * 0.5 + (cy - y + high + r * 0.35)) / r * 0.24 })).join('');
  for (let i = 0; i < 7; i++) { const u = x + between(rnd, -0.7, 0.7) * r, v = y - high + between(rnd, -0.1, 0.25) * r; out += line([[u, v], [u + 0.6, v + between(rnd, 5, 13)]], ramp(greens, between(rnd, 0.35, 0.6)), 0.5); }
  return out;
}
module.exports = { GREENS, JUNGLE, DRY, leaf, blade, clump, bush, fern, grass, ivy, tree };
