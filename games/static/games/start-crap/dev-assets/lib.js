'use strict';
// Drawing helpers. Everything is measured in the game's pixels, but drawn as vectors, so a leaf can be 2.3 pixels long.
// Light comes from the upper left, everywhere.

function random(seed) {                              // -> a function giving 0 to 1, always the same for the same seed
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const between = (rnd, a, b) => a + (b - a) * rnd(), pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const f = n => +n.toFixed(2);

// ---- color ----
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const hex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((n, i) => n + (q[i] - n) * t)); };
const lit = (c, t) => t >= 0 ? mix(c, '#fff2c8', Math.min(1, t)) : mix(c, '#0c1018', Math.min(1, -t));     // sunlight is warm, shade is cool
function ramp(colors, t) { t = Math.max(0, Math.min(0.999, t)) * (colors.length - 1); return mix(colors[Math.floor(t)], colors[Math.floor(t) + 1], t % 1); }

// ---- shapes ----
const points = list => list.map(([x, y]) => f(x) + ',' + f(y)).join(' ');
const poly = (list, fill, more = '') => `<polygon points="${points(list)}" fill="${fill}" ${more}/>`;
const line = (list, stroke, w = 0.5, more = '') => `<polyline points="${points(list)}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const rect = (x, y, w, h, fill, more = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${more}/>`;
const oval = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${more}/>`;
const group = (matrix, inside) => `<g transform="matrix(${matrix.map(f).join(' ')})">${inside}</g>`;
let clips = 0;
const clip = (list, inside) => { const id = 'c' + clips++; return `<clipPath id="${id}"><polygon points="${points(list)}"/></clipPath><g clip-path="url(#${id})">${inside}</g>`; };
const fresh = () => { clips = 0; };                  // before each picture, so the same drawing always gives the same file

function rough(rnd, list, step, amount) {            // a straight-edged outline, made ragged
  const out = [];
  list.forEach(([x, y], i) => {
    const [x1, y1] = list[(i + 1) % list.length], n = Math.max(1, Math.round(Math.hypot(x1 - x, y1 - y) / step));
    for (let k = 0; k < n; k++) out.push([x + (x1 - x) * k / n + between(rnd, -amount, amount), y + (y1 - y) * k / n + between(rnd, -amount, amount)]);
  });
  return out;
}
const blob = (rnd, x, y, rx, ry, n = 9, wild = 0.25) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + between(rnd, -wild, wild); return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; });
function hull(list) {
  const p = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = pts => { const h = []; for (const q of pts) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half([...p].reverse())];
}

// The ground is seen the way StarCraft's is: a square tile grid, with buildings turned so their edges run 2 across for each 1 down.
// x goes down and right, y goes down and left, z goes up.
const iso = (x, y, z = 0) => [x - y, (x + y) / 2 - z];

module.exports = { random, between, pick, f, mix, lit, ramp, hex, rgb, poly, line, rect, oval, group, clip, fresh, rough, blob, hull, iso, points };
