'use strict';
// The units. StarCraft's were 3D models, rendered from every side. These are too: balls, limbs, and flat patches, posed in
// 3D, then drawn as vectors for each of 16 directions.
//
// A model is a function (pose, m) that adds parts to m. x is forward, y is to its right, z is up, in the game's pixels.
const { f, lit, mix, poly, line, hull, points } = require('./lib');
const WAYS = 16, SIZE = 60, FLAT = 0.6, RISE = 0.8;  // FLAT: how squashed the ground looks from up here. RISE: how much of its height shows

function Model(way, tip) {                           // tip(p): moves every point, for falling over
  const a = way / WAYS * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), parts = [], shade = [], defs = new Map();
  const spin = p => { const [x, y, z] = tip ? tip(p) : p; return [x * c - y * s, x * s + y * c, z]; };
  const flat = ([x, y, z]) => [x, y * FLAT - z * RISE], depth = ([, y, z]) => y * RISE + z * FLAT, cast = ([x, y, z]) => [x + z * 0.5, y * FLAT + z * 0.12];
  const toward = n => { const [, y, z] = spin(n), [, y0, z0] = spin([0, 0, 0]); return (y - y0) * RISE + (z - z0) * FLAT; };     // is this side of it facing us?
  const sun = n => { const [x, y, z] = spin(n), o = spin([0, 0, 0]); return -(x - o[0]) * 0.5 - (y - o[1]) * 0.15 + (z - o[2]) * 0.75; };
  const capsule = ([x0, y0], r0, [x1, y1], r1) => {
    const d = Math.hypot(x1 - x0, y1 - y0);
    if (d <= Math.abs(r0 - r1) + 0.01) { const [x, y, r] = r0 > r1 ? [x0, y0, r0] : [x1, y1, r1]; return `M${f(x - r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x + r)} ${f(y)}A${f(r)} ${f(r)} 0 1 0 ${f(x - r)} ${f(y)}Z`; }
    const w = Math.atan2(y1 - y0, x1 - x0), t = Math.acos((r0 - r1) / d), at = (x, y, r, q) => f(x + Math.cos(q) * r) + ' ' + f(y + Math.sin(q) * r);
    return `M${at(x0, y0, r0, w + t)}A${f(r0)} ${f(r0)} 0 ${t < Math.PI / 2 ? 1 : 0} 1 ${at(x0, y0, r0, w - t)}L${at(x1, y1, r1, w - t)}A${f(r1)} ${f(r1)} 0 ${t > Math.PI / 2 ? 1 : 0} 1 ${at(x1, y1, r1, w + t)}Z`;
  };
  const put = (d, svg) => parts.push([d, svg]);
  const m = {
    ball(p, r, color, near = 0) {
      const q = spin(p), [x, y] = flat(q), id = 'g' + color.slice(1); defs.set(id, color);
      put(depth(q) + near, `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${id})" stroke="${lit(color, -0.75)}" stroke-width="0.35"/>`);
      const [u, v] = cast(q); shade.push(`<ellipse cx="${f(u)}" cy="${f(v)}" rx="${f(r)}" ry="${f(r * 0.65)}"/>`);
    },
    limb(p, r0, q, r1, color, near = 0) {            // thick at one end, thin at the other
      const a = spin(p), b = spin(q), [x0, y0] = flat(a), [x1, y1] = flat(b), layer = (k, dx, dy, c) => `<path d="${capsule([x0 + dx * r0, y0 + dy * r0], r0 * k, [x1 + dx * r1, y1 + dy * r1], r1 * k)}" fill="${c}"/>`;
      put((depth(a) + depth(b)) / 2 + near, `<path d="${capsule([x0, y0], r0 + 0.2, [x1, y1], r1 + 0.2)}" fill="${lit(color, -0.75)}"/>` + layer(1, 0, 0, lit(color, -0.38)) + layer(0.78, -0.18, -0.2, color) + layer(0.42, -0.36, -0.42, lit(color, 0.3)));
      shade.push(`<path d="${capsule(cast(a), r0 * 0.85, cast(b), r1 * 0.85)}"/>`);
    },
    patch(list, color, n, near = 0) {                // something flat, only seen from the side it faces (n)
      if (n && toward(n) < 0.08) return;
      const q = list.map(spin); put(q.reduce((t, p) => t + depth(p), 0) / q.length + near, poly(q.map(flat), n ? lit(color, Math.max(-0.5, Math.min(0.25, sun(n) * 0.5 - 0.15))) : color));
    },
    stroke(list, color, w, n, near = 0) {
      if (n && toward(n) < 0) return;
      const q = list.map(spin); put(q.reduce((t, p) => t + depth(p), 0) / q.length + near, line(q.map(flat), color, w));
    },
    seen: n => toward(n) > 0,
    done() {
      const grads = [...defs].map(([id, c]) => `<radialGradient id="${id}" cx="0.34" cy="0.28" r="0.8"><stop offset="0" stop-color="${lit(c, 0.5)}"/><stop offset="0.35" stop-color="${c}"/><stop offset="1" stop-color="${lit(c, -0.62)}"/></radialGradient>`).join('');
      return { art: `<defs>${grads}</defs>` + parts.sort((p, q) => p[0] - q[0]).map(p => p[1]).join(''), shadow: `<g fill="#000">${shade.join('')}</g>` };
    },
  };
  return m;
}
const knee = (hip, foot, bend) => hip.map((v, i) => (v + foot[i]) / 2 + (i === 0 ? bend : 0));

// ---- the quarterback ----
const BLUE = '#2c5fc4', WHITE = '#e8e4d8', GOLD = '#e8b030', SKIN = '#c08a5c', LEATHER = '#8a4a24', SOLE = '#25252c';
function football(m, [x, y, z], [dx, dy, dz], roll = 0) {
  const at = k => [x + dx * k, y + dy * k, z + dz * k];
  m.limb(at(-2.7), 0.45, at(0), 2.2, LEATHER, 1); m.limb(at(0), 2.2, at(2.7), 0.45, LEATHER, 1.01);
  m.stroke([at(-1.85), at(-1.8)], WHITE, 1.4, null, 1.6); m.stroke([at(1.8), at(1.85)], WHITE, 1.4, null, 1.6);
  if (roll % 2 === 0) m.stroke([at(-0.7), at(0.7)].map(([a, b, c]) => [a, b, c + 1.8]), WHITE, 0.8, null, 2);
}
function quarterback({ step = null, arm = 0, ball = true, lean = 0, breathe = 0, turn = 0 }, m) {
  const run = step !== null, bob = run ? Math.abs(Math.sin(step)) * 1.1 : breathe, hz = 10.5 + bob, L = lean + (run ? 1.8 : 0);
  for (const s of [-1, 1]) {
    const q = step + (s < 0 ? Math.PI : 0), foot = run ? [Math.cos(q) * 6, s * 2.1, Math.max(0, -Math.sin(q)) * 5 + 0.9] : [arm ? (s < 0 ? 4 : -4) : 0.4, s * 3.2, 0.9];
    const hip = [0, s * 2, hz], k = knee(hip, foot, run ? 2 + Math.max(0, -Math.sin(q)) * 1.6 : 1);
    m.limb(hip, 2.5, k, 1.9, WHITE); m.limb(k, 1.8, [foot[0], foot[1], foot[2] + 1.2], 1.35, BLUE);
    m.stroke([[hip[0], hip[1] + s * 2.3, hip[2]], [k[0], k[1] + s * 1.8, k[2]]], GOLD, 0.9, [0, s, 0], 1);
    m.limb(foot, 1.3, [foot[0] + 2.6, foot[1], foot[2] - 0.1], 1, SOLE);
  }
  const cs = Math.cos(turn), sn = Math.sin(turn), up = ([x, y, z]) => [L * (z - hz) / 10 + x * cs - y * sn, x * sn + y * cs, z + bob * 0.2], way = ([x, y, z]) => [x * cs - y * sn, x * sn + y * cs, z];
  m.limb([0, -1.4, hz], 2.5, [0, 1.4, hz], 2.5, WHITE); m.stroke([[2.6, -2, hz + 1.4], [2.6, 2, hz + 1.4]], GOLD, 0.9, [1, 0, 0], 2);
  m.limb(up([0, 0, hz + 2]), 3.4, up([0, 0, hz + 7]), 4.4, BLUE);
  for (const s of [-1, 1]) {                         // the big pads
    m.ball(up([0, s * 5, hz + 9]), 3.5, BLUE, 0.5); m.stroke([up([1.5, s * 7.4, hz + 9.4]), up([0, s * 8.2, hz + 9]), up([-1.5, s * 7.4, hz + 9.4])], GOLD, 0.9, way([0, s, 0]), 3);
  }
  m.limb(up([0, -3.4, hz + 9.6]), 2.7, up([0, 3.4, hz + 9.6]), 2.7, BLUE);
  for (const s of [-1, 1]) {                         // number 1, front and back
    const x = s * 4.5, z = hz + 7.4, n = way([s, 0, 0.2]);
    m.patch([[x, -0.8, z + 2.2], [x, 0.9, z + 2.2], [x, 0.9, z - 3], [x, -0.8, z - 3]].map(up), WHITE, n, 5); m.patch([[x, -1.9, z - 2.3], [x, 1.9, z - 2.3], [x, 1.9, z - 3.4], [x, -1.9, z - 3.4]].map(up), WHITE, n, 5);
  }
  const wave = run ? Math.cos(step) * 4 : 0;
  // the throwing arm is the right one. arm: 0 by the side, 1 wound up, 2 cocked, 3 let go, 4 followed through
  const [elbow, hand] = [[[1 - wave * 0.3, 7.6, hz + 4.6], [4.5 - wave * 0.4, 5.6, hz + 5.2]], [[-2, 8.4, hz + 7], [2, 7.4, hz + 10.5]], [[-3.6, 8.6, hz + 9.6], [-4.4, 8, hz + 15]], [[4, 7, hz + 11.5], [8.4, 5.2, hz + 13]], [[4.8, 4.6, hz + 6.4], [6.8, 0.6, hz + 3]]][arm];
  m.limb(up([0, 6, hz + 8.6]), 1.8, up(elbow), 1.5, SKIN); m.limb(up(elbow), 1.5, up(hand), 1.2, SKIN); m.ball(up(hand), 1.4, SKIN);
  m.limb(up([0, -6, hz + 8.6]), 1.8, up([1 + wave * 0.5, -7.8, hz + 4.4]), 1.5, SKIN);
  const off = arm === 2 || arm === 1 ? [7, -5, hz + 9] : [4 + wave, -6, hz + 4]; m.limb(up([1 + wave * 0.5, -7.8, hz + 4.4]), 1.5, up(off), 1.2, SKIN); m.ball(up(off), 1.4, SKIN);
  if (ball && arm < 3) football(m, up([hand[0] + 0.6, hand[1] + 0.4, hand[2] + 0.8]), arm === 2 ? [0.8, 0, 0.6] : [0.9, 0, 0.3]);
  // the helmet
  const hx = L * 1.5 + 0.4, H = hz + 15.4, at = (x, y, z) => [hx + x * cs - y * sn, x * sn + y * cs, H + z];
  m.ball(at(0, 0, 0), 4.9, GOLD, 1);
  const over = Array.from({ length: 9 }, (_, i) => { const q = -0.4 + i / 8 * 3.4; return at(Math.cos(q) * 4.8, 0, Math.sin(q) * 4.8); });
  for (let i = 0; i < 8; i++) { const q = -0.4 + (i + 0.5) / 8 * 3.4; m.stroke([over[i], over[i + 1]], BLUE, 1.5, way([Math.cos(q), 0, Math.sin(q)]), 6); }
  m.patch([[4.2, -2.9, 0.9], [4.7, 0, 1.2], [4.2, 2.9, 0.9], [3.8, 3, -2.6], [4.5, 0, -3.6], [3.8, -3, -2.6]].map(p => at(...p)), SKIN, way([1, 0, -0.1]), 5);
  for (const s of [-1, 1]) m.stroke([at(4.7, s * 1.3, -0.2), at(4.7, s * 1.5, -0.3)], '#1a1418', 1, way([1, s * 0.3, 0]), 6);
  for (const z of [-1.7, -3.3]) m.stroke([[3, -4, z + 0.4], [5.6, -1.9, z], [6, 0, z], [5.6, 1.9, z], [3, 4, z + 0.4]].map(p => at(...p)), '#d4d4dc', 0.75, way([1, 0, 0]), 7);
  m.stroke([at(6, 0, -1.7), at(6, 0, -3.3)], '#d4d4dc', 0.75, way([1, 0, 0]), 7);
  for (const s of [-1, 1]) m.stroke([at(-0.6, s * 4.8, -1.1), at(-0.5, s * 4.9, -1)], '#5a3c10', 1.5, way([0, s, 0]), 5);
}

// ---- the firefighter: a big coat, a tank of water, and a hose ----
const COAT = '#c49a56', TROUSERS = '#a87e40', SHINY = '#dcf268', ENGINE = '#d2322a', BRASS = '#e0b040', GLOVE = '#33343c', HIDE = '#8a5c40';
function firefighter({ step = null, brace = 0, shake = 0, breathe = 0 }, m) {      // brace: feet apart, leaning into it, with the hose up. shake: it's hard to hold on to
  const run = step !== null, bob = run ? Math.abs(Math.sin(step)) * 1 : breathe, hz = 11 + bob - brace * 1.3, L = (run ? 1.6 : 0.2) + brace * 1.6, sway = run ? Math.cos(step) * 0.7 : shake * 0.6;
  for (const s of [-1, 1]) {
    const q = step + (s < 0 ? Math.PI : 0), foot = run ? [Math.cos(q) * 5.4, s * 2.6, Math.max(0, -Math.sin(q)) * 4.4 + 1.1] : [brace ? -s * 5 * brace : 0.4, s * (3.4 + brace * 0.6), 1.1];
    const hip = [0, s * 2.2, hz], k = knee(hip, foot, run ? 2 + Math.max(0, -Math.sin(q)) * 1.4 : 0.9 + brace);
    m.limb(hip, 3, k, 2.5, TROUSERS); m.limb(k, 2.4, [foot[0], foot[1], foot[2] + 2.6], 2.2, TROUSERS); m.stroke([[-2, 1.6 * s, 0], [0, 2.3 * s, 0], [2, 1.4 * s, 0]].map(([x, y]) => [foot[0] + x, foot[1] + y * 0.9, foot[2] + 3.4]), SHINY, 1.1, [0, s, 0], 2.4);
    m.limb([foot[0], foot[1], foot[2] + 1.4], 1.9, foot, 1.6, SOLE); m.limb(foot, 1.6, [foot[0] + 2.8, foot[1], foot[2] - 0.1], 1.3, SOLE);
  }
  const up = (x, y, z) => [x + L * z / 10, y + sway * z / 12, hz + z];      // z: from the hips
  m.limb(up(0, 0, -0.6), 4.9, up(0, 0, 7.4), 4.7, COAT, 0.4); m.limb(up(0, -3.2, 8.8), 2.9, up(0, 3.2, 8.8), 2.9, COAT, 0.5);
  for (const z of [0.4, 5]) for (const [n, line] of [[[1, 0, 0], [[2.6, -4.2], [4.7, -1.8], [5, 0], [4.7, 1.8], [2.6, 4.2]]], [[0, 1, 0], [[2.8, 4.1], [0, 5.1], [-2.8, 4.1]]], [[0, -1, 0], [[2.8, -4.1], [0, -5.1], [-2.8, -4.1]]]]) m.stroke(line.map(([x, y]) => up(x, y, z)), SHINY, 1.4, n, 5.4);
  m.stroke([up(4.9, 0, -2.4), up(4.9, 0, 9)], lit(COAT, -0.5), 0.8, [1, 0, 0], 5.6);
  // the tank on its back
  m.limb(up(-7, 0, 0.2), 3.6, up(-7, 0, 9.4), 3.6, ENGINE, -1.2); m.limb(up(-7, 0, 12.6), 1.2, up(-7, 0, 13.8), 1.2, BRASS, -0.6);
  for (const z of [1.6, 7.8]) m.stroke([up(-7, -3.6, z), up(-9.7, -2.4, z), up(-10.6, 0, z), up(-9.7, 2.4, z), up(-7, 3.6, z)], WHITE, 1.1, [-1, 0, 0], 3); for (const s of [-1, 1]) m.stroke([up(4, s * 2.8, 3), up(3.4, s * 3, 9.4), up(0, s * 3.2, 11.8)], GLOVE, 1.2, [1, 0, 0.3], 5.8);
  // the arms, and the hose from the tank to the nozzle
  const wave = run ? Math.cos(step) * 1.4 : 0, b = brace, grip = [up(6 + b * 2.4, 2.6 - b, 3 + b * 3 + wave * 0.3 + shake * 0.4), up(8.6 + b * 4, -1.4, 3.4 + b * 3.4 + wave * 0.3 - shake * 0.4)], [r, l] = grip, tip = l.map((v, i) => v + (v - r[i]) * 0.25 + (i ? 0 : 3.4)), end = tip.map((v, i) => v + (i ? 0 : 2.6));
  for (const [s, hand] of [[1, r], [-1, l]]) { const e = up(1.8 + b, s * 7.2, 4.4 + b); m.limb(up(0, s * 5, 8.4), 2.6, e, 2.2, COAT, 1); m.limb(e, 2.2, hand, 1.7, COAT, 1.6); m.stroke([[0, 0], [0, 1]].map(([x, i]) => e.map((v, j) => v + (hand[j] - v) * (0.55 + i * 0.12) + (j === 1 ? s * 1.6 : j === 2 ? 0.8 : 0))), SHINY, 1.4, null, 3.4); m.ball(hand, 1.9, GLOVE, 2.4); }
  const tube = [up(-6, 3.4, 1), up(-3, 7.6, -2.6), up(2.4, 7.4, -3), up(5, 4.6, 0.6 + b), r, l]; for (let i = 0; i < 5; i++) m.limb(tube[i], 1.15, tube[i + 1], 1.15, HIDE, i < 3 ? 1.4 : 2);
  m.limb(l, 1.3, tip, 1.5, BRASS, 2.6); m.limb(tip, 1.2, end, 1.7, ENGINE, 2.8);
  // the helmet, with a brim that's long at the back
  const at = (x, y, z) => up(1 + x, y, 15.8 + z);
  m.ball(at(0, 0, -1), 3.9, SKIN, 1); if (m.seen([1, 0, 0])) for (const s of [-1, 1]) m.ball(at(3.5, s * 1.5, -0.8), 0.7, '#1a1418', 4); m.stroke([at(3.4, -1.6, -2.8), at(4, 0, -3), at(3.4, 1.6, -2.8)], '#6e3c28', 1.1, [1, 0, 0], 4);
  const brim = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2, c = Math.cos(a); return at(c * (c < 0 ? 7.4 : 4.8) - 0.2, Math.sin(a) * 4.9, 1.9 - (c < 0 ? c * c * 1.8 : 0)); });
  m.patch(brim, lit(ENGINE, -0.25), [0, 0, 1], 2.6); m.limb(at(-0.6, 0, 2.4), 4.1, at(0, 0, 3.4), 3.4, ENGINE, 3.4);
  m.stroke([at(-4.4, 0, 3.4), at(-2, 0, 6.6), at(1.4, 0, 6.9), at(3.6, 0, 4.4)], lit(ENGINE, 0.3), 1.2, null, 6.5);
  m.patch([[3.9, -1.7, 2.6], [3.9, 1.7, 2.6], [3.6, 1.9, 5], [3.3, 0, 6.6], [3.6, -1.9, 5]].map(p => at(...p)), BRASS, [1, 0, 0.2], 8);
}

// ---- the nurse: a starched cap, a navy cape, and a big spoon of something that tastes awful ----
const LINEN = '#f0eee8', NAVY = '#26345e', LINING = '#c8323a', HAIR = '#6e4024', SATCHEL = '#6a3a22', TONIC = '#7a4a1c', SPOON = '#c8ccd4', FAIR = '#d8a47c';
function nurse({ step = null, breathe = 0, dose = 0, swing = null, near = false }, m) {      // dose: 0.5 pouring it, 1 here it comes. swing: the bag, 0 wound up, 1 there, 2 past it
  const run = step !== null, bob = run ? Math.abs(Math.sin(step)) * 0.9 : breathe, hz = 12 + bob, L = (run ? 1.3 : 0.1) + dose * 1.4 + (swing === 1 ? 1.8 : swing === 0 ? -0.8 : 0), sway = run ? Math.cos(step) * 0.6 : 0;
  for (const s of [-1, 1]) {
    const q = step + (s < 0 ? Math.PI : 0), foot = run ? [Math.cos(q) * 5, s * 1.7, Math.max(0, -Math.sin(q)) * 3.8 + 1] : [dose === 1 || swing === 1 ? -s * 3 : 0.3, s * 1.9, 1];
    m.limb([foot[0] * 0.45, s * 1.6, 7], 1.6, [foot[0], foot[1], foot[2] + 1.2], 1.2, LINEN); m.limb(foot, 1.2, [foot[0] + 2.4, foot[1], foot[2] - 0.1], 1, '#dcdce0');
  }
  const up = (x, y, z) => [x + L * z / 10, y + sway * z / 12, hz + z], kick = run ? Math.sin(step * 2) * 0.5 : 0;      // z: from the waist
  // the dress, and the cape over it
  m.limb(up(kick, 0, -5), 4.5, up(0, 0, 1), 3, LINEN, 0.3); m.limb(up(0, 0, 1), 2.9, up(0, 0, 6.4), 3.5, LINEN, 0.5); m.limb(up(0, -2.4, 7.2), 2.2, up(0, 2.4, 7.2), 2.2, LINEN, 0.5);
  m.stroke([up(1.8, -2.6, 0.8), up(3.2, 0, 0.8), up(1.8, 2.6, 0.8)], lit(LINEN, -0.35), 1.2, [1, 0, 0], 4);
  const blow = run ? 2.2 + Math.sin(step * 2) * 0.8 : 0.5, hem = up(-3 - blow, 0, -3.4), neck = up(-1.4, 0, 7.6);
  m.limb(neck, 3.4, hem, 5, NAVY, -1.4); for (const s of [-1, 1]) { m.limb(up(-0.6, s * 3, 7.6), 2.1, up(-2.6 - blow, s * 4, -2.4), 1.9, NAVY, 0.2); m.stroke([up(1.3, s * 3.2, 7.8), up(0.4, s * 5, 3), up(-1.2 - blow, s * 5.4, -3.6)], LINING, 1.3, [0.7, s * 0.7, 0], 2.6); }
  m.ball(up(3.4, 0, 5.8), 0.8, BRASS, 3);      // the clasp
  // the spoon arm is the right one. the bag hangs from the other
  const wave = run ? Math.cos(step) * 2.6 : 0, [re, rh] = dose === 1 ? [[3.6, 5, 5.4], [8.4, 3, 7.4]] : dose ? [[2, 6, 3.4], [5.6, 2.4, 5]] : [[0.6 - wave * 0.3, 5.8, 3], [3 - wave, 5.4, -0.2]];
  const [le, lh] = dose && dose < 1 ? [[2, -6, 4], [5.6, -1, 7.4]] : swing === 0 ? [[-2.6, -6.4, 4.6], [-6, -7.4, 3.6]] : swing === 1 ? [[4, -5, 6], [9, -1.6, 6]] : swing === 2 ? [[3.6, -2.4, 4.4], [6.6, 3, 2.6]] : [[0.4 + wave * 0.3, -5.8, 3], [1.6 + wave * 0.6, -6, -1]];
  for (const [s, e, h] of [[1, re, rh], [-1, le, lh]]) { m.limb(up(0, s * 3.9, 7), 1.9, up(...e), 1.5, LINEN, 1.6); m.limb(up(...e), 1.3, up(...h), 1.05, FAIR, 2); m.ball(up(...h), 1.35, FAIR, 2.4); }
  if (dose) {
    const [x, y, z] = rh; m.stroke([up(x, y, z + 0.6), up(x + 3.4, y - 0.4, z + 1)], SPOON, 1.4, null, 3); m.ball(up(x + 5, y - 0.5, z + 1.1), 2.3, SPOON, 3.2); m.ball(up(x + 5, y - 0.5, z + 2), 1.4, TONIC, 4);
  }
  if (dose && dose < 1) { const [x, y, z] = lh; m.limb(up(x + 0.4, y, z + 1.6), 1.7, up(x + 1.8, y + 1.2, z), 1.5, TONIC, 3.4); m.limb(up(x + 1.8, y + 1.2, z), 0.8, up(x + 3, y + 2, z - 1.2), 0.7, LINEN, 3.6); }
  else {                                             // the bag: hanging down, or flying out in front
    const [x, y, z] = lh, out = swing === null ? 0 : 1, put = (i, j, k) => (out ? up(x + (swing === 0 ? -1 : 1) * (1.4 - k * 0.8), y + j + (swing === 2 ? 2 : 0), z + i * 0.8 - 1) : up(x + i, y + j, z + k - 1));
    box(m, put, [-3.4, 3.4], [-1.7, 1.7], [-5.6, -1.2], SATCHEL, 2.2); for (const s of [-1, 1]) { m.stroke([put(-0.4, s * 1.8, -3.3), put(0.4, s * 1.8, -3.3)], BRASS, 1.2, null, 3.2); }
    m.stroke([put(-1.6, 0, -1.2), put(-1, 0, 0.6), put(1, 0, 0.6), put(1.6, 0, -1.2)], SATCHEL, 0.9, null, 2.6);
  }
  // the head: a bob, and a cap that's been starched until it stands up by itself
  const at = (x, y, z) => up(0.7 + x, y, 13.2 + z);
  m.ball(at(-0.7, 0, 0.5), 4.1, HAIR, 0.6); for (const s of [-1, 1]) m.limb(at(-0.4, s * 3, 0.4), 1.7, at(0.2, s * 3.2, -2.2), 1.5, HAIR, 1.2); m.ball(at(0.9, 0, -0.4), 3.3, FAIR, 1.6);
  m.limb(at(1.8, -1.8, 2.3), 1.2, at(1.8, 1.6, 2.7), 1.3, HAIR, 2.8);
  if (m.seen([1, 0, 0])) for (const s of [-1, 1]) { if (near) m.stroke([at(3.7, s * 1.3, 0.5), at(3.7, s * 1.3, 0.1)], '#1a1418', 0.75, null, 5); else m.ball(at(3.7, s * 1.35, -0.3), 0.65, '#1a1418', 5); }      // near: for the portrait, where small eyes show m.stroke([at(3.8, -0.9, -2), at(4.1, 0, -2.1), at(3.8, 0.9, -2)], '#b8303c', 1.1, [1, 0, 0], 5);
  m.limb(at(-0.6, -2.7, 4), 1.7, at(-0.6, 2.7, 4), 1.7, LINEN, 4); m.limb(at(-1.2, -1.9, 5.5), 1.5, at(-1.2, 1.9, 5.5), 1.5, LINEN, 4.4); m.stroke([at(1, -3, 4.3), at(1.2, 0, 4.5), at(1, 3, 4.3)], NAVY, 1.1, [1, 0, 0.2], 7);
}

// ---- the exterminator: coveralls, a sprayer, and a coil on their back that robots don't like ----
const DRAB = '#98a068', COPPER = '#c8743a', JAW = '#6a6660', TOOTH = '#a8a49c', RUST = '#7c4e34', SPARK = '#bfe8ff', MEAT = '#b83038', FAT = '#f0d8c4';
function exterminator({ step = null, breathe = 0, aim = 0, puff = 0, zap = 0, kneel = 0, near = false }, m) {      // aim: the sprayer, up. puff: how far in the pump is. zap: the coil, lit up. kneel: setting a trap
  const run = step !== null, bob = run ? Math.abs(Math.sin(step)) * 1 : breathe, hz = 11.4 + bob - kneel * 4.6, L = (run ? 1.6 : 0.1) + aim * 0.8 + kneel * 4.4 - zap * 0.6, sway = run ? Math.cos(step) * 0.6 : 0;
  for (const s of [-1, 1]) {
    const q = step + (s < 0 ? Math.PI : 0), foot = run ? [Math.cos(q) * 5.6, s * 2.3, Math.max(0, -Math.sin(q)) * 4.6 + 1] : kneel ? [s > 0 ? 3.6 : -6, s * 2.8, 1] : [aim || zap ? -s * 3.4 : 0.3, s * (2.8 + zap), 1];
    const hip = [0, s * 2, hz], k = kneel ? [s > 0 ? 4.6 : 0.4, s * 3, s > 0 ? 7 : 2] : knee(hip, foot, run ? 2 + Math.max(0, -Math.sin(q)) * 1.5 : 0.9);
    m.limb(hip, 2.6, k, 2.1, DRAB); m.limb(k, 2, [foot[0], foot[1], foot[2] + 2], 1.6, DRAB); m.limb([foot[0], foot[1], foot[2] + 1.4], 1.6, foot, 1.4, HIDE); m.limb(foot, 1.4, [foot[0] + 2.6, foot[1], foot[2] - 0.1], 1.1, HIDE);
  }
  const up = (x, y, z) => [x + L * z / 10, y + sway * z / 12, hz + z];
  m.limb(up(0, 0, 0), 3.4, up(0, 0, 6.6), 3.9, DRAB, 0.4); m.limb(up(0, -2.8, 7.8), 2.5, up(0, 2.8, 7.8), 2.5, DRAB, 0.5);
  m.stroke([up(3, -2.6, 0.6), up(3.8, 0, 0.6), up(3, 2.6, 0.6)], HIDE, 1.6, [1, 0, 0], 4.6); m.stroke([up(3.9, 0, 1.6), up(4.1, 0, 7.4)], lit(DRAB, -0.5), 0.8, [1, 0, 0], 4.8);
  for (const s of [-1, 1]) m.stroke([up(3, s * 2.3, 1.4), up(3.4, s * 2.5, 6.6), up(0.4, s * 2.9, 10.2)], HIDE, 1.3, [1, 0, 0.3], 5);
  // the coil: a box of batteries, a copper winding, and a ring on top
  box(m, (x, y, z) => up(x - 6.4, y, z), [-2.4, 2.4], [-3.4, 3.4], [-0.6, 4], CARBON, -0.6); m.limb(up(-6.4, 0, 4.4), 1.9, up(-6.4, 0, 13), 1.7, COPPER, 0.4);
  for (const z of [5.4, 7.4, 9.4, 11.4]) m.stroke([up(-6.4, -1.9, z), up(-8.3, 0, z), up(-6.4, 1.9, z)], lit(COPPER, -0.45), 0.8, [-1, 0, 0], 2.4);
  const hoop = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2; return up(-6.4 + Math.cos(a) * 3.3, Math.sin(a) * 3.3, 14.4); }); for (let i = 0; i < 12; i++) m.limb(hoop[i], 1.25, hoop[i + 1], 1.25, zap ? SPARK : TOOTH, 1);
  if (zap) for (let i = 0; i < 5; i++) { const a = i * 1.26 + zap * 2.1, r = 6 + (i % 2) * 2.4; m.stroke([up(-6.4 + Math.cos(a) * 3.6, Math.sin(a) * 3.6, 14.8), up(-6.4 + Math.cos(a + 0.35) * r * 0.75, Math.sin(a + 0.35) * r * 0.75, 17.4), up(-6.4 + Math.cos(a) * r, Math.sin(a) * r, 19 - i % 3)], '#ffffff', 1, null, 8); }
  // a trap, folded shut, on their hip
  if (!kneel) { for (const s of [-1, 1]) m.stroke([up(-3.6, 5.2 + s * 0.5, -0.4), up(-2.6, 5.4 + s * 0.6, -4.4), up(0.4, 5.6 + s * 0.6, -5.6), up(3, 5.4 + s * 0.6, -4), up(3.4, 5.2 + s * 0.5, -0.4)], s > 0 ? JAW : TOOTH, 1.3, null, 2.6); }
  // the arms, and the sprayer: a pump, with a can under the end of it
  const wave = run ? Math.cos(step) * 1.6 : 0, [r, l] = kneel ? [[7, 2.6, -1], [7.4, -2.6, -1]] : zap ? [[-0.6, 8.6, 9.4], [0.4, -8.4, 9.4]] : [[3.6 + aim * 1.4 - puff * -1.6, 3.4 - aim, 1.6 + aim * 3.4 + wave * 0.3], [7.4 + aim * 2.4, -1.2, 2 + aim * 4 + wave * 0.3]];
  for (const [s, h] of [[1, r], [-1, l]]) { const e = kneel ? [4, s * 5, 3.4] : zap ? [0, s * 7, 5] : [1.6, s * 5.8, 3.6 + aim]; m.limb(up(0, s * 4.2, 7.6), 2, up(...e), 1.7, DRAB, 1); m.limb(up(...e), 1.6, up(...h), 1.3, DRAB, 1.6); m.ball(up(...h), 1.6, HIDE, 2.4); }
  if (!kneel && !zap) { const dir = l.map((v, i) => (v - r[i]) / 5), end = l.map((v, i) => v + dir[i] * 3.4); m.limb(up(...r), 0.7, up(...l), 0.7, TOOTH, 2.4); m.limb(up(...l), 1.5, up(...end), 1.5, ENGINE, 2.8); m.ball(up(end[0] - 0.4, end[1], end[2] - 2.2), 1.9, TOOTH, 2.8); }
  // the head, and a flat cap
  const at = (x, y, z) => up(0.7 + x, y, 13.6 + z);
  m.ball(at(0, 0, 0), 3.7, SKIN, 1); m.ball(at(-1.1, 0, 0.5), 3.5, '#3a2c24', 0.8); if (m.seen([1, 0, 0])) for (const s of [-1, 1]) { if (near) m.stroke([at(3.4, s * 1.35, 0.6), at(3.4, s * 1.35, 0.2)], '#1a1418', 0.8, null, 5); else m.ball(at(3.4, s * 1.4, 0), 0.65, '#1a1418', 5); } m.stroke([at(3.3, -1.4, -1.7), at(3.8, 0, -1.6), at(3.3, 1.4, -1.7)], '#3a2c24', 1.2, [1, 0, 0], 5);
  m.limb(at(-1.4, 0, 4), 3, at(0.6, 0, 3.8), 2.8, '#7a6a58', 3); m.limb(at(-0.6, -1.6, 3), 2.2, at(-0.6, 1.6, 3), 2.2, '#7a6a58', 2.8); m.limb(at(3.2, -1.5, 2.7), 0.8, at(3.2, 1.5, 2.7), 0.8, '#4a4038', 5);
}
// The trap: jaws big enough for a dinosaur, with a cut of meat on the plate. shut: 0 open, 1 snapped
function trap({ shut = 0, glint = 0 }, m) {
  const R = 14, N = 12, jaw = (s, i, out = 0, lift = 0) => { const a = i / N * Math.PI, y = Math.sin(a) * (R + out), tilt = shut ? 1.38 : 0.16; return [Math.cos(a) * (R + out * 0.4), s * (y * Math.cos(tilt) + (shut ? 0.8 : 0.6)) + (shut ? 0 : 0), 1.4 + y * Math.sin(tilt) + lift]; };
  for (const s of [-1, 1]) { m.limb([s * R, 0, 1.2], 1.9, [s * (R + 8), 0, 1.2], 2.6, JAW, -1); m.stroke([[s * (R + 1), -1.4, 2.6], [s * (R + 7.4), -1.8, 3.2]], TOOTH, 0.9, null, 2); }      // the springs
  m.limb([-R, 0, 0.8], 1.3, [R, 0, 0.8], 1.3, JAW, -2); m.limb([0, -R + 1, 0.7], 1.1, [0, R - 1, 0.7], 1.1, JAW, -2.2);
  if (!shut) {
    m.patch(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return [Math.cos(a) * 7.4, Math.sin(a) * 7.4, 1.8]; }), RUST, [0, 0, 1], 0);
    m.limb([-2.6, -0.8, 3.2], 3.7, [2.8, 1.2, 3.2], 3, FAT, 1); m.limb([-2.4, -0.7, 4.3], 3, [2.5, 1, 4.2], 2.3, MEAT, 3); m.limb([3.6, 1.6, 4], 1, [8, 3.6, 3.6], 1.1, BONE, 3.4); m.ball([8.4, 4.7, 3.6], 1.3, BONE, 3.6); m.ball([9, 3, 3.6], 1.3, BONE, 3.6); m.stroke([[-3.6, -1.4, 7], [-0.6, -0.4, 7.1], [1.4, 0.8, 6.8]], lit(MEAT, 0.45), 0.8, null, 6);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < N; i++) m.limb(jaw(s, i), 1.35, jaw(s, i + 1), 1.35, i % 5 === 2 ? RUST : TOOTH, 1);
    for (let i = 1; i < N; i++) { const p = jaw(s, i + (shut && s > 0 ? 0.5 : 0)), tip = shut ? [p[0], -s * 2.4, p[2] + 0.6] : [p[0] * 0.94, p[1] * 0.94, p[2] + 5.4]; m.limb(p, 1.15, tip, 0.25, glint ? '#ffffff' : '#d0ccc4', 2); }
  }
}

// ---- the compy: a chicken-sized dinosaur with opinions ----
const ORANGE = '#d8743a', BELLY = '#f0d8a0', STRIPE = '#5c2430', CLAW = '#2a1a1c';
function compy({ step = null, bite = 0, sway = 0, look = 0, rear = 0 }, m) {      // bite: how far it lunges. rear: how upright
  const run = step !== null, bob = run ? Math.abs(Math.cos(step)) * 1.1 : 0, hz = 8.2 + bob, fx = bite * 3;
  const body = (x, y, z) => { const c = Math.cos(rear), s = Math.sin(rear); return [fx + x * c - z * s, y, hz + x * s + z * c]; };
  for (const s of [-1, 1]) {
    const q = step + (s < 0 ? Math.PI : 0), foot = run ? [Math.cos(q) * 5.4 + 0.5, s * 1.8, Math.max(0, -Math.sin(q)) * 4 + 0.6] : [s * 0.8 + 1 + (bite ? -2 * s : 0), s * 2.2, 0.6];
    const hip = [fx * 0.6 - 0.5, s * 1.7, hz - 0.4], k = [(hip[0] + foot[0]) / 2 + 2.4, s * 2.3, (hip[2] + foot[2]) / 2 + 0.6], ankle = [foot[0] - 1.8, foot[1], foot[2] + 2.2];
    m.limb(hip, 2.4, k, 1.3, ORANGE, 0.4); m.limb(k, 1.1, ankle, 0.75, lit(ORANGE, -0.12)); m.limb(ankle, 0.75, foot, 0.7, BELLY);
    for (const t of [-0.9, 0, 0.9]) m.stroke([foot, [foot[0] + 2.4, foot[1] + t, foot[2] - 0.4]], CLAW, 0.65);
  }
  // tail, body, and neck, from back to front
  const wag = k => Math.sin((run ? step : sway) - k * 0.9) * k * 0.9, tail = [[-2, 0, 0], [-6, wag(1), 0.4], [-10, wag(2), 0.9], [-14, wag(3), 1.8], [-18, wag(3.6), 3.2]].map(p => body(...p)), thick = [2.7, 1.9, 1.3, 0.8, 0.35];
  for (let i = 0; i < 4; i++) { m.limb(tail[i], thick[i], tail[i + 1], thick[i + 1], ORANGE); const [x, y, z] = tail[i + 1], r = thick[i + 1]; if (i < 3) m.stroke([[x, y - r, z + r * 0.3], [x, y, z + r], [x, y + r, z + r * 0.3]], STRIPE, 1.1, null, 2); }
  m.limb(body(-1, 0, 0), 3, body(4.6, 0, 0.9), 2.5, ORANGE); m.limb(body(0, 0, -1.1), 2.2, body(4.8, 0, 0), 1.9, BELLY, -0.8);
  for (const x of [-1, 1.4, 3.8]) m.stroke([body(x - 0.6, -2.6, 1), body(x, 0, 3), body(x - 0.6, 2.6, 1)], STRIPE, 1.2, null, 2.4);
  const lk = look * 1.6, neck = body(7.4 - rear * 2, lk * 0.3, 4 + rear * 1.5), head = [neck[0] + 1.6 + bite * 2.4, lk, neck[2] + 2.8 - bite * 2.2];
  m.limb(body(4.4, 0, 1), 2.1, neck, 1.6, ORANGE, 0.2); m.limb(neck, 1.6, head, 1.7, ORANGE, 0.4); m.limb(body(5.2, 0, 0.2), 1.4, [neck[0] + 0.7, neck[1], neck[2] - 0.4], 0.9, BELLY, 0.3);
  const f1 = Math.cos(look * 0.5), f2 = Math.sin(look * 0.5), at = (x, y, z) => [head[0] + x * f1 - y * f2, head[1] + x * f2 + y * f1, head[2] + z], open = bite ? 1.5 : 0.15;
  m.ball(at(0, 0, 0.2), 2.9, ORANGE, 1); m.limb(at(0.6, 0, 0.4), 2.2, at(5.6, 0, 0), 1.1, ORANGE, 1.4);
  m.limb(at(0.6, 0, -0.9), 1.2, at(4.3, 0, -1 - open), 0.6, BELLY, 0.8);
  if (bite) m.stroke([at(1.5, 0, -0.7), at(4.2, 0, -0.9)], '#8c2030', 0.9, null, 2);
  m.stroke([at(-2, 0, 2), at(0, 0, 2.6), at(2.2, 0, 1.9)], STRIPE, 1.3, null, 3);
  for (const s of [-1, 1]) { if (!m.seen([0.35, s, 0.25])) continue; m.ball(at(1, s * 1.9, 1.1), 1.35, '#f8e060', 3); m.stroke([at(1.3, s * 2.8, 1.4), at(1.35, s * 2.8, 1)], '#140c10', 1, null, 5); }
  for (const s of [-1, 1]) {                         // small arms, big plans
    const high = bite ? (s > 0 ? bite : 1 - bite) : 0, sh = body(4.6, s * 2, -0.2), e = [sh[0] + 1.2 + high * 1.4, sh[1] + s * 0.8, sh[2] - 1.4 + high * 3], h = [e[0] + 2 + high * 1.6, e[1] - s * 0.4, e[2] - 0.6 + high * 2.4];
    m.limb(sh, 0.95, e, 0.75, ORANGE, 1); m.limb(e, 0.75, h, 0.55, ORANGE, 1); for (const t of [-0.6, 0.6]) m.stroke([h, [h[0] + 1.7, h[1] + t, h[2] - 0.9]], CLAW, 0.6, null, 1.5);
  }
}

// The same model, smaller
const small = (model, k) => (pose, m) => { const at = p => p.map(v => v * k); model(pose, { seen: m.seen, ball: (p, r, c, near = 0) => m.ball(at(p), r * k, c, near * k), limb: (p, r0, q, r1, c, near = 0) => m.limb(at(p), r0 * k, at(q), r1 * k, c, near * k), stroke: (list, c, w, n, near = 0) => m.stroke(list.map(at), c, Math.max(0.6, w * k), n, near * k), patch: (list, c, n, near = 0) => m.patch(list.map(at), c, n, near * k) }); };
const tiny = small(compy, 0.62);

// ---- the velociraptor: feathers, a long stiff tail, and one big claw on each foot ----
const RED = '#b83a34', ASH = '#ecdcc0', SOOT = '#3a2028', PLUME = '#e8b83c', HOOK = '#f4eee0';
function velociraptor({ step = null, tilt = 0.06, up = 0, crouch = 0, kick = 0, arms = 0, bite = 0, open = 0, sway = 0, look = 0 }, m) {      // kick: legs out in front, claws first. arms: how far out they reach
  const run = step !== null, bob = run ? Math.abs(Math.cos(step)) * 1.4 : 0, hz = 13 + bob + up - crouch * 4.5, lunge = bite * 4 - crouch * 2;
  const body = (x, y, z) => { const c = Math.cos(tilt), s = Math.sin(tilt); return [x * c - z * s + lunge, y, hz + x * s + z * c]; };
  for (const s of [-1, 1]) {
    const q = step + (s < 0 ? Math.PI : 0), rest = run ? [Math.cos(q) * 9 + 0.8, s * 2, Math.max(0, -Math.sin(q)) * 6 + 0.8] : [s * (1.4 + bite * 2 + crouch * 1.5) + 1, s * 3, 0.8], reach = [11 + s * 1.4 + lunge, s * 3.2, hz - 4.6 + s * 0.8], foot = rest.map((v, i) => v + (kick ? (i === 2 ? up : 0) * (1 - kick) + (reach[i] - v) * kick : 0));
    const hip = [lunge - 0.6, s * 2.4, hz - 0.4], k = [(hip[0] + foot[0]) / 2 + 3.6 - kick * 2, s * 3.2, (hip[2] + foot[2]) / 2 + 0.8 + kick * 3], ankle = [foot[0] - 2.8 + kick * 0.6, foot[1], foot[2] + 3.6 - kick * 3.4];
    m.limb(hip, 3.7, k, 1.8, RED, 0.4); m.limb(k, 1.5, ankle, 0.95, lit(RED, -0.15)); m.limb(ankle, 0.95, foot, 0.9, ASH);
    for (const t of [-1, 1]) m.stroke([foot, [foot[0] + 2.8, foot[1] + t, foot[2] - 0.5 + kick * 1.5]], CLAW, 0.9);
    m.stroke([foot, [foot[0] + 1.8, foot[1] - s * 0.3, foot[2] + 2.4], [foot[0] + 4 + kick * 1.6, foot[1] - s * 0.3, foot[2] + 1.9 - kick * 0.6]], HOOK, kick ? 1.6 : 1.2, null, kick ? 4 : 1.5);      // the big one, held up off the ground
  }
  const wag = k => Math.sin((run ? step : sway) - k * 0.5) * k * 0.5, tail = [[-2.6, 0, 0.2], [-8.5, wag(1), 0.4], [-14.5, wag(2), 0.8], [-20.5, wag(3), 1.4], [-26, wag(4), 2]].map(p => body(...p)), thick = [3.4, 2.1, 1.4, 1, 0.6];
  for (let i = 0; i < 4; i++) { m.limb(tail[i], thick[i], tail[i + 1], thick[i + 1], RED); const [x, y, z] = tail[i + 1], r = thick[i + 1]; if (i < 3) m.stroke([[x, y - r, z + r * 0.3], [x, y, z + r], [x, y + r, z + r * 0.3]], SOOT, 1.6, null, 2); }
  for (const [i, wide] of [[0, 2.6], [0.45, 3.4], [0.9, 2.8]]) for (const s of [-1, 1]) { const p = tail[3].map((v, j) => v + (tail[4][j] - v) * i); m.stroke([p, [p[0] - 3.4, p[1] + s * wide, p[2] + 0.4]], i === 0.45 ? PLUME : SOOT, 1.4, null, 0.6); }      // the fan on the end
  m.limb(body(-1, 0, 0), 3.8, body(6.6, 0, 0.6), 3.2, RED); m.limb(body(0, 0, -1.5), 2.7, body(6.8, 0, -0.6), 2.3, ASH, -0.8);
  for (const x of [-1.8, 0.8, 3.4, 6]) m.stroke([body(x - 0.9, -3.4, 0.8), body(x, 0, 3.8), body(x - 0.9, 3.4, 0.8)], SOOT, 1.5, null, 3);
  const chest = body(6.8, 0, 1.2), lk = look * 1.8, neck = [chest[0] + 3.4 + bite * 1.6, lk * 0.4, chest[2] + 3.6 - bite * 2 - crouch * 1.4], head = [neck[0] + 2.4 + bite * 2.4, lk, neck[2] + 3 - bite * 2.2 - crouch];
  m.limb(chest, 2.7, neck, 2, RED, 0.2); m.limb(neck, 2, head, 2, RED, 0.4); m.limb(body(7.4, 0, 0), 1.9, [neck[0] + 0.9, neck[1], neck[2] - 0.8], 1.2, ASH, 0.4);
  const f1 = Math.cos(look * 0.5), f2 = Math.sin(look * 0.5), at = (x, y, z) => [head[0] + x * f1 - y * f2, head[1] + x * f2 + y * f1, head[2] + z];
  for (const [x, z, l] of [[-1.6, 1.4, 3.4], [-0.4, 2.2, 4.2], [0.8, 2.6, 3.2]]) m.stroke([at(x, 0, z), at(x - l, 0, z + l * 0.55)], PLUME, 1.4, null, 1);      // swept-back crest
  m.ball(at(0, 0, 0.2), 2.8, RED, 1.4); m.limb(at(0.6, 0, 0.5), 2.2, at(7.4, 0, -0.1), 1.2, RED, 2); m.limb(at(0.6, 0, -0.9), 1.4, at(6.2, 0, -1 - open * 3), 0.7, ASH, 1.2);
  if (open) { m.stroke([at(2, 0, -0.8), at(6, 0, -0.9 - open * 1.2)], '#7c1828', 1.4, null, 2.4); for (const s of [-1, 1]) m.stroke([at(3, s, -0.9), at(6.8, s * 0.8, -1.1)], HOOK, 0.8, null, 3); }
  for (const s of [-1, 1]) {
    if (m.seen([0.35, s, 0.25])) { m.stroke([at(-1.4, s * 2.3, 1.1), at(3.4, s * 1.9, 0.9)], SOOT, 1.7, null, 3); m.ball(at(1.4, s * 2, 1.1), 1.25, '#f8e060', 4); m.stroke([at(1.7, s * 2.9, 1.5), at(1.75, s * 2.9, 0.9)], '#140c10', 1, null, 6); }
    const sh = body(6.4, s * 2.7, -0.8), e = [sh[0] + 1 + arms * 1.8, sh[1] + s * (1 + arms * 1.6), sh[2] - 2.2 + arms * 2.4], h = [e[0] + 2.8 + arms * 1.4, e[1] - s * (0.2 + arms * 0.4), e[2] - 0.6 + arms];
    m.limb(sh, 1.4, e, 1.1, RED, 1); m.limb(e, 1.1, h, 0.8, RED, 1.2); for (const i of [0.1, 0.5, 0.9]) { const p = e.map((v, j) => v + (h[j] - v) * i); m.stroke([p, [p[0] - 3.4, p[1] + s * (0.8 + arms * 1.6), p[2] - 1.6]], i === 0.5 ? PLUME : SOOT, 1.3, null, 0.8); }      // almost wings
    for (const t of [-0.8, 0.8]) m.stroke([h, [h[0] + 2.2, h[1] + t, h[2] - 1 + arms * 0.8]], HOOK, 0.8, null, 2);
  }
}

// ---- the dilophosaurus: two crests, and a fan around its neck that opens when it's about to spit ----
const TEAL = '#2c9c94', CREAM = '#ecdfa4', CREST = '#d8344c', DARK = '#1c4450', FAN = ['#f0b430', '#e8702c', '#c02c3c'], VENOM = '#a8e83c';
function dilophosaurus({ step = null, fan = 0, rear = 0, jab = 0, open = 0, sway = 0, look = 0 }, m) {      // fan: how open. rear: head back. jab: head forward. open: its mouth
  const run = step !== null, bob = run ? Math.abs(Math.cos(step)) * 1.3 : 0, hz = 12 + bob, tilt = 0.12 + rear * 0.22 - jab * 0.1;
  const body = (x, y, z) => { const c = Math.cos(tilt), s = Math.sin(tilt); return [x * c - z * s + jab * 1.5, y, hz + x * s + z * c]; };
  for (const s of [-1, 1]) {
    const q = step + (s < 0 ? Math.PI : 0), foot = run ? [Math.cos(q) * 7.4 + 0.8, s * 2.4, Math.max(0, -Math.sin(q)) * 5 + 0.8] : [s * (fan || jab ? 3 : 1.2) + 1.2, s * 3.1, 0.8];
    const hip = [-0.5 + jab, s * 2.4, hz - 0.4], k = [(hip[0] + foot[0]) / 2 + 3.4, s * 3.2, (hip[2] + foot[2]) / 2 + 0.9], ankle = [foot[0] - 2.6, foot[1], foot[2] + 3.4];
    m.limb(hip, 3.5, k, 1.9, TEAL, 0.4); m.limb(k, 1.6, ankle, 1, lit(TEAL, -0.12)); m.limb(ankle, 1, foot, 0.95, CREAM);
    for (const t of [-1.3, 0, 1.3]) m.stroke([foot, [foot[0] + 3.2, foot[1] + t, foot[2] - 0.6]], CLAW, 0.9);
  }
  const wag = k => Math.sin((run ? step : sway) - k * 0.8) * k * 0.8, tail = [[-2.6, 0, 0.2], [-7.5, wag(1), 0.2], [-12, wag(2), 0.6], [-16.5, wag(3), 1.8], [-21, wag(3.8), 3.6]].map(p => body(...p)), thick = [3.6, 2.6, 1.8, 1.1, 0.45];
  for (let i = 0; i < 4; i++) { m.limb(tail[i], thick[i], tail[i + 1], thick[i + 1], TEAL); const [x, y, z] = tail[i + 1], r = thick[i + 1]; if (i < 3) m.stroke([[x, y - r, z + r * 0.3], [x, y, z + r], [x, y + r, z + r * 0.3]], DARK, 1.5, null, 2); }
  m.limb(body(-1, 0, 0), 4, body(6, 0, 1), 3.4, TEAL); m.limb(body(0, 0, -1.5), 2.9, body(6.2, 0, -0.3), 2.5, CREAM, -0.8);
  for (const x of [-1.6, 1.6, 4.8]) m.stroke([body(x - 0.8, -3.6, 1.2), body(x, 0, 4), body(x - 0.8, 3.6, 1.2)], DARK, 1.6, null, 3);
  // the neck goes up in a curve, and the head turns on top of it
  const chest = body(6, 0, 1.6), lk = look * 1.8, neck = [chest[0] + 3 - rear * 1.6 + jab * 2.4, lk * 0.4, chest[2] + 5 - jab * 1.2], head = [neck[0] + 1.8 - rear * 1.4 + jab * 3, lk, neck[2] + 4 - jab * 2];
  m.limb(chest, 2.9, neck, 2.1, TEAL, 0.2); m.limb(neck, 2.1, head, 2.1, TEAL, 0.4); m.limb(body(7, 0, 0.4), 2, [neck[0] + 1, neck[1], neck[2] - 0.6], 1.2, CREAM, 0.4);
  const f1 = Math.cos(look * 0.5), f2 = Math.sin(look * 0.5), at = (x, y, z) => [head[0] + x * f1 - y * f2, head[1] + x * f2 + y * f1, head[2] + z];
  if (fan) {                                         // a ruffled cone behind the head, in three rings, swept back so it shows from the side too
    const N = 14, R = 3 + 8.4 * fan, wide = 0.55 + 0.45 * fan, rim = (i, k) => { const q = i / N * Math.PI * 2, r = R * k * (k === 1 && i % 2 ? 0.88 : 1); return at(-0.8 - 5.6 * k + (i % 2 ? 0.5 : -0.3) * k, Math.sin(q) * r * wide, Math.cos(q) * r - 0.6); };
    const faces = i => { const q = i / N * Math.PI * 2, y = Math.sin(q) * 0.75, z = Math.cos(q) * 0.75; return [f1 - y * f2, f2 + y * f1, z]; };
    for (const [side, deep] of [[1, 0], [-1, -0.3]]) for (let i = 0; i < N; i++) for (const [j, a, b] of [[0, 0.1, 0.5], [1, 0.5, 0.82], [2, 0.82, 1]])
      m.patch([rim(i, a), rim(i + 1, a), rim(i + 1, b), rim(i, b)], lit(FAN[j], deep - (i % 2) * 0.16), faces(i + 0.5).map(v => v * side), -0.6);
    for (let i = 0; i < N; i += 2) m.stroke([rim(i, 0.3), rim(i, 0.98)], lit(FAN[2], -0.35), 0.6, faces(i), 0.4);
  } else for (const s of [-1, 1]) m.limb(at(-0.6, s * 1.9, 0), 1.1, at(-4.2, s * 2.3, -3.6), 0.7, FAN[1], 0.5);      // folded back along the neck
  m.ball(at(0, 0, 0.2), 3.3, TEAL, 1.4); m.limb(at(0.8, 0, 0.5), 2.6, at(7, 0, 0), 1.5, TEAL, 2);
  m.limb(at(0.8, 0, -1.1), 1.6, at(5.8, 0, -1.1 - open * 2.4), 0.9, CREAM, 1.2);
  if (open) { m.stroke([at(2.2, 0, -0.9), at(5.6, 0, -1 - open * 0.9)], '#7c1828', 1.5, null, 2.6); m.ball(at(6.2, 0, -0.8 - open * 0.6), 0.9, VENOM, 3); }
  for (const s of [-1, 1]) {
    const c = [[-1.4, 1.2, 2.2], [0.2, 1.6, 5], [3, 1.6, 5.4], [5.4, 1, 1.4]].map(([x, y, z]) => at(x, s * y, z)); m.patch(c, CREST, null, 3 + (m.seen([0, s, 0]) ? 0.5 : 0)); m.stroke([c[0], c[1], c[2], c[3]], lit(CREST, -0.5), 0.5, null, 3.1 + (m.seen([0, s, 0]) ? 0.5 : 0));
    if (m.seen([0.35, s, 0.25])) { m.ball(at(1.4, s * 2.3, 1.1), 1.35, '#f8e060', 4); m.stroke([at(1.7, s * 3.3, 1.5), at(1.75, s * 3.3, 0.9)], '#140c10', 1, null, 6); }
    const sh = body(6, s * 2.8, -0.6), e = [sh[0] + 1.4 + fan, sh[1] + s * (0.8 + fan * 1.6), sh[2] - 2 + fan * 1.4], h = [e[0] + 2.6, e[1] - s * 0.2, e[2] - 0.6 + fan * 1.8];
    m.limb(sh, 1.3, e, 1, TEAL, 1); m.limb(e, 1, h, 0.75, TEAL, 1); for (const t of [-0.8, 0.8]) m.stroke([h, [h[0] + 2.1, h[1] + t, h[2] - 1]], CLAW, 0.75, null, 1.5);
  }
}
// What it spits: a glob, and what comes off it on the way
function venom(m, n) { const w = [0, 0.5, 0, -0.5][n]; m.limb([-5.4, w, 0.4], 0.35, [0, 0, 0], 1.9, VENOM); m.ball([0.6, 0, 0], 2.3 + (n % 2) * 0.3, VENOM, 1); m.ball([-4.4 - n * 0.7, w * 2 - 0.6, -0.4], 0.75, VENOM); }

// ---- the forklift, and the one who drives it ----
const YELLOW = '#e8ac1c', STEEL = '#8c929c', IRON = '#3c4048', RUBBER = '#24242a', VEST = '#f06a20', OVERALLS = '#2c5fc4', HAT = '#f0f0ea', GLOW = '#ffd23c';
function box(m, put, [x0, x1], [y0, y1], [z0, z1], color, near = 0) {
  const face = (list, n) => { const q = list.map(p => put(...p)); m.patch(q, color, n, near); m.stroke([...q, q[0]], lit(color, -0.6), 0.4, n, near + 0.05); };
  for (const [x, s] of [[x0, -1], [x1, 1]]) face([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], [s, 0, 0]);
  for (const [y, s] of [[y0, -1], [y1, 1]]) face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, s, 0]);
  face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
}
function forklift({ roll = 0, lift = 0, dash = 0, lean = 0, bounce = 0, look = 0, light = false }, m) {      // roll: how far the wheels have turned. lift: the forks, 0 to 1. dash: the whole thing lunging. lean: the driver
  const put = (x, y, z) => [x + dash, y, z + bounce], L = 1.6 + lift * 19;
  for (const s of [-1, 1]) for (const [x, r] of [[5, 3.5], [-8, 2.9]]) {
    const y = s * 5.9, hub = Array.from({ length: 9 }, (_, i) => { const q = i / 9 * Math.PI * 2; return [x + dash + Math.cos(q) * r * 0.55, y + s * 1.3, r + Math.sin(q) * r * 0.55]; });
    m.limb([x + dash, s * 4.6, r], r, [x + dash, y, r], r, RUBBER, s * 0.5); m.patch(hub, STEEL, [0, s, 0], 3);
    m.stroke([-1, 1].map(k => [x + dash + Math.cos(roll) * r * 0.5 * k, y + s * 1.4, r - Math.sin(roll) * r * 0.5 * k]), IRON, 0.9, [0, s, 0], 3.2);
  }
  // the body, and the big weight at the back
  box(m, put, [-7, 7.4], [-5, 5], [3, 8.6], YELLOW); box(m, put, [-12.5, -6.6], [-5.4, 5.4], [3.4, 13], YELLOW, 0.3);
  for (let i = 0; i < 3; i++) m.patch([[-12.6, -4.6 + i * 3.4, 4.4], [-12.6, -3 + i * 3.4, 4.4], [-12.6, -1.6 + i * 3.4, 8.4], [-12.6, -3.2 + i * 3.4, 8.4]].map(p => put(...p)), RUBBER, [-1, 0, 0], 3);
  for (const s of [-1, 1]) m.patch([[-6, s * 5.05, 4.4], [6.4, s * 5.05, 4.4], [6.4, s * 5.05, 5.6], [-6, s * 5.05, 5.6]].map(p => put(...p)), OVERALLS, [0, s, 0], 2);
  box(m, put, [4.4, 7.2], [-4.4, 4.4], [8.6, 13], YELLOW, 0.4); box(m, put, [-6.2, -1], [-3.2, 3.2], [8.6, 11.4], RUBBER, 0.2); box(m, put, [-7, -5.4], [-3.2, 3.2], [11.4, 17], RUBBER, -0.4);
  // the operator: overalls, a vest you can see from space, and a hard hat
  const b = (x, y, z) => put(x + lean * (z - 11) * 0.12, y, z);
  for (const s of [-1, 1]) { m.limb(b(-2.8, s * 1.7, 12.4), 1.8, put(2, s * 2.1, 12.4), 1.5, OVERALLS, 1); m.limb(put(2, s * 2.1, 12.4), 1.5, put(3.4, s * 2.1, 9.4), 1.2, OVERALLS, 1); }
  m.limb(b(-2.9, 0, 13.4), 2.8, b(-2.6, 0, 18.4), 3.3, VEST, 1.2);
  for (const s of [-1, 1]) m.stroke([b(0.2, s * 1.6, 19.4), b(0.3, s * 1.6, 14)], '#f8f0a0', 1, [1, 0, 0], 4);
  m.stroke([b(-5.7, -1.8, 16.6), b(-5.9, 1.8, 16.6)], '#f8f0a0', 1.1, [-1, 0, 0], 3);
  for (const s of [-1, 1]) { const e = b(-0.6, s * 4.2, 15.4), h = put(3.1, s * 2, 15.6); m.limb(b(-2.6, s * 3.3, 18.8), 1.6, e, 1.3, OVERALLS, 1.6); m.limb(e, 1.3, h, 1.05, SKIN, 2); m.ball(h, 1.25, SKIN, 2.4); }
  m.stroke(Array.from({ length: 13 }, (_, i) => { const q = i / 12 * Math.PI * 2; return put(3.5 + Math.sin(q) * 0.9, Math.cos(q) * 2.7, 15 + Math.sin(q) * 1.6); }), RUBBER, 0.9, null, 2.2);
  const hd = b(-2, 0, 23.2), c = Math.cos(look), n = Math.sin(look), at = (x, y, z) => [hd[0] + x * c - y * n, hd[1] + x * n + y * c, hd[2] + z];
  m.limb(b(-2.6, 0, 19), 1.5, hd, 1.6, SKIN, 1.4); m.ball(at(0, 0, 0), 3.7, SKIN, 2.4);
  for (const s of [-1, 1]) m.stroke([at(3.3, s * 1.2, 0.3), at(3.3, s * 1.2, -0.3)], '#1a1418', 1, [c - s * n * 0.3, n + s * c * 0.3, 0], 6);
  m.stroke([at(3.5, -1.4, -1.5), at(3.7, 0, -1.3), at(3.5, 1.4, -1.5)], '#5a3420', 1.1, [c, n, 0], 6);      // a mustache
  m.ball(at(-0.7, 0, 3.4), 3.3, HAT, 3.4); m.stroke([at(1.6, -3, 2.6), at(3.7, -1.6, 2.5), at(4.2, 0, 2.5), at(3.7, 1.6, 2.5), at(1.6, 3, 2.6)], HAT, 1.3, [c, n, 0.9], 5);
  m.patch([[3.2, -2.5, 1.5], [3.6, 0, 1.7], [3.2, 2.5, 1.5], [3, 2.4, -1.6], [3.4, 0, -2.8], [3, -2.4, -1.6]].map(p => at(...p)), lit(SKIN, 0.2), [c, n, 0.2], 5.5);
  // the cage over them. it's open, so they show
  const post = (p, q, w = 1.25) => m.stroke([put(...p), put(...q)], IRON, w, null, 2);
  for (const s of [-1, 1]) { post([6.6, s * 4.8, 13], [4.2, s * 4.8, 30.5], 1.1); post([-7.4, s * 4.8, 13], [-6.8, s * 4.8, 30.5], 1.1); post([4.2, s * 4.8, 30.5], [-6.8, s * 4.8, 30.5], 1.3); }
  for (const x of [4.2, -6.8]) post([x, -4.8, 30.5], [x, 4.8, 30.5], 1.3);
  m.ball(put(-6.8, 0, 31.8), 1.3, light ? '#ffe890' : '#e07818', 4);
  // the mast, and the forks
  const high = 24 + Math.max(0, lift - 0.5) * 8;
  for (const s of [-1, 1]) { m.limb(put(9.2, s * 3.3, 1.4), 1, put(9.2, s * 3.3, high), 1, IRON, 0.5); m.limb(put(6.6, s * 3, 5), 0.6, put(9, s * 3, 10), 0.6, STEEL, 0.2); }
  m.stroke([put(9.2, -3.3, high), put(9.2, 3.3, high)], IRON, 1.6, null, 1); m.stroke([put(9.2, 0, 3), put(9.2, 0, L + 5)], STEEL, 0.9, null, 0.6);
  box(m, put, [10, 11], [-4.4, 4.4], [L + 0.4, L + 5], STEEL, 0.8);
  for (const s of [-1, 1]) box(m, put, [10.6, 21.5], [s * 2.7 - 0.95, s * 2.7 + 0.95], [L - 0.6, L + 0.5], '#c4c8d0', 1.4);
}

// ---- the quadcopter drone, and the package it's here to deliver ----
const SHELL = '#26272d', TRIM = '#787a82', CARDBOARD = '#b98a52', TAPE = '#e2c894', CARBON = '#2c2e38';
function parcel(m, put, tall = 9.4, near = 0) {      // sitting under (0, 0, 0). the mark on its side is a frown
  box(m, put, [-6, 6], [-6, 6], [-tall, 0], CARDBOARD, near);
  m.patch([[-6, -1.1, 0.05], [6, -1.1, 0.05], [6, 1.1, 0.05], [-6, 1.1, 0.05]].map(p => put(...p)), TAPE, [0, 0, 1], near + 0.3);
  if (tall > 5) for (const s of [-1, 1]) { m.stroke([[-3.2, -6.6], [-1.6, -4.7], [1.6, -4.7], [3.2, -6.6]].map(([x, z]) => put(x, s * 6.1, z)), CARBON, 1.1, [0, s, 0], near + 0.6); m.stroke([[-3.2, -6.6], [-1.6, -4.7], [1.6, -4.7], [3.2, -6.6]].map(([y, z]) => put(s * 6.1, y, z)), CARBON, 1.1, [s, 0, 0], near + 0.6); }
}
function drone({ spin = 0, up = 0, nose = 0, load = 1, light = false }, m) {      // nose: how far it tips forward. load: how much of a box there is, 0 to 1
  const H = 25 + up, c = Math.cos(nose), s = Math.sin(nose), put = (x, y, z) => [x * c + z * s, y, H + z * c - x * s];
  if (load) {
    parcel(m, (x, y, z) => put(x, y, z - 3.4), 1 + load * 8.4, -1);
    for (const k of [-1, 1]) m.stroke([put(0.5, k * 3, -1), put(0.5, k * 6.3, -3.6), put(0.5, k * 6.3, -3.6 - load * 4)], CARBON, 1, null, k > 0 ? 1 : -0.5);      // the claw that holds it
  } else for (const k of [-1, 1]) m.stroke([put(0.5, k * 3, -1), put(0.5, k * 6.6, -3.4), put(0.5, k * 6, -7)], CARBON, 1, null, 0.5);
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const x = i * 8.6, y = j * 8.6, R = 5.4, ring = Array.from({ length: 17 }, (_, n) => { const q = n / 16 * Math.PI * 2; return put(x + Math.cos(q) * R, y + Math.sin(q) * R, 2.4); });
    m.limb(put(i * 2, j * 2, 0.2), 1.3, put(x, y, 0.6), 1, SHELL); m.limb(put(x, y, 0), 1.3, put(x, y, 2), 1.1, CARBON, 0.4);
    m.stroke(ring, i > 0 ? TRIM : SHELL, 1, null, 0.8);      // gray in front, black behind
    for (const turn of [0, Math.PI / 2]) { const q = spin * i * j + turn; m.stroke([-1, 1].map(k => put(x + Math.cos(q) * R * 0.85 * k, y + Math.sin(q) * R * 0.85 * k, 2.8)), turn ? '#74767e' : '#9a9ca4', 1.1, null, 1); }
    m.ball(put(x, y, 3), 0.9, CARBON, 1.4);
  }
  m.limb(put(-4, 0, 0.4), 3, put(3.6, 0, 0.4), 3.4, SHELL, 1.5); m.limb(put(-3.4, 0, 2.6), 1.5, put(1.6, 0, 2.8), 1.7, TRIM, 2.4);
  m.ball(put(5.6, 0, -0.2), 2.3, CARBON, 2.6); if (m.seen([1, 0, 0.35])) m.ball(put(7.2, 0, 0), 1.25, light ? '#ff8a7a' : '#f03848', 4);      // its eye
  m.stroke([put(-5.4, 0, 2.6), put(-7, 0, 6.4)], CARBON, 0.8, null, 2); m.ball(put(-7, 0, 6.6), 0.9, light ? '#a8ffb0' : '#38c050', 3);
}

// ---- the brachiosaurus: a hammer at both ends ----
const CLAY = '#b07a5a', MUD = '#6c4038', SAND = '#e6cfa0', BONE = '#ddd6c4', TOE = '#4a3430';
// Where the neck goes, as [forward, up] from the shoulders to the head
const NECKS = { up: [[13, 29], [18, 38], [22, 47], [24, 55], [27, 58]], back: [[12, 30], [13, 41], [12, 51], [11, 60], [14, 64]], down: [[14, 28], [22, 29], [30, 23], [35, 14], [38, 6]], low: [[14, 29], [21, 34], [28, 34], [34, 30], [38, 28]] };
function brachiosaurus({ step = null, neck = 'up', swing = 0, lift = 0, dip = 0, sway = 0, look = 0 }, m) {      // swing: the tail, to one side or the other. lift: and how high. dip: the front end going down
  const run = step !== null, bob = run ? Math.abs(Math.cos(step * 2)) * 0.7 : 0, put = (x, y, z) => [x, y, z + bob - dip * Math.max(0, x + 10) * 0.14];
  for (const front of [1, 0]) for (const s of [-1, 1]) {
    const q = step + (front ? 0 : Math.PI / 2) + (s < 0 ? Math.PI : 0), x = front ? 9.5 : -9, foot = run ? [x + Math.cos(q) * 5, s * 6.6, Math.max(0, -Math.sin(q)) * 3.4 + 2.6] : [x + (front ? 0.6 : 0) * s, s * 7, 2.6], hip = put(x, s * 5.6, front ? 22 : 19);
    const k = knee(hip, foot, front ? 0.8 : 1.6); m.limb(hip, front ? 4.8 : 5.4, k, 3.9, CLAY, 0.4); m.limb(k, 3.9, foot, 3.5, lit(CLAY, -0.1), 0.2);
    for (const t of [-1.9, 0, 1.9]) if (m.seen([1, t * 0.2, 0])) m.ball([foot[0] + 2.9, foot[1] + t, 1.2], 1, BONE, 2);
    m.limb([foot[0], foot[1], 1.5], 3.5, [foot[0] + 0.4, foot[1], 1.4], 3.5, TOE, -0.3);
  }
  // the tail, from the hips to the club
  const back = [[-11, 21, 7], [-19, 19.5, 5], [-27, 17, 3.5], [-34, 15, 2.5], [-40, 14.5, 2]].map(([x, z, r], i) => { const a = (swing + Math.sin((run ? step : sway) - i * 0.6) * 0.1) * i / 3.2, d = -x - 11; return [[-11 - Math.cos(a) * d, Math.sin(a) * d, z + bob + lift * i * 1.6], r]; });
  for (let i = 0; i < 4; i++) { m.limb(back[i][0], back[i][1], back[i + 1][0], back[i + 1][1], CLAY); const [[x, y, z], r] = back[i + 1]; if (i < 3) m.stroke([[x, y - r * 0.8, z + r * 0.6], [x, y, z + r], [x, y + r * 0.8, z + r * 0.6]], MUD, 1.8, null, 3); }
  const [tip] = back[4]; m.ball(tip, 4.6, BONE, 1); for (const [i, j] of [[0, -4.4], [0, 4.4], [-4, 0]]) m.limb([tip[0] + i * 0.5, tip[1] + j * 0.5, tip[2] + 1], 2, [tip[0] + i, tip[1] + j, tip[2] + 2], 1.1, BONE, 1.6);
  // the body
  m.limb(put(-8, 0, 21), 9.4, put(8, 0, 25), 10, CLAY); m.limb(put(-6, 0, 17), 6.8, put(8, 0, 20), 7.2, SAND, -3);
  for (const [x, y, r] of [[-9, 4, 2.4], [-4, -5, 2.8], [0, 4.6, 2.6], [4, -3.4, 2.2], [8, 5, 2.6], [10, -5, 2], [-12, -2.6, 1.8], [-6, 0.4, 1.9], [4, 1, 1.7]]) {      // spots
    const z = 21 + (x + 8) * 0.25, n = [0, y, Math.sqrt(Math.max(1, 90 - y * y))], q = Math.hypot(...n) / 9.9, c = [x, n[1] / q, z + n[2] / q];
    m.patch(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2; return put(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * n[2] / 9.9, c[2] - Math.sin(a) * r * n[1] / 9.9); }), MUD, n.map(v => v / 9.9), 11);
  }
  // the neck, and what's on the end of it
  const line = NECKS[neck].map(([x, z], i) => [x, look * i * 1.3, z + bob]), thick = [6.4, 4.8, 3.9, 3.4, 3.2];
  for (let i = 0; i < 4; i++) {
    m.limb(line[i], thick[i], line[i + 1], thick[i + 1], CLAY, 1 + i * 0.3); const [a, b] = [line[i], line[i + 1]], d = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (b[2] - a[2]) / d, nz = -(b[0] - a[0]) / d, t = thick[i];      // its throat, and stripes on the other side
    m.limb([a[0] + nx * t * 0.5, a[1], a[2] + nz * t * 0.5], t * 0.6, [b[0] + nx * t * 0.4, b[1], b[2] + nz * t * 0.4], t * 0.5, SAND, m.seen([nx, 0, nz]) ? 2.2 : -2);
    if (i) m.stroke([[a[0] - nx * t * 0.7, a[1] - t * 0.75, a[2] - nz * t * 0.7], [a[0] - nx * t, a[1], a[2] - nz * t], [a[0] - nx * t * 0.7, a[1] + t * 0.75, a[2] - nz * t * 0.7]], MUD, 1.7, [-nx, 0, -nz], 6);
  }
  const hd = line[4], nose = neck === 'down' ? 1.1 : neck === 'back' ? -0.35 : 0.15, c = Math.cos(nose), s = Math.sin(nose), at = (x, y, z) => [hd[0] + x * c - z * s, hd[1] + y + look * x * 0.12, hd[2] - x * s + z * c + (neck === 'down' ? 1.5 : 0)];
  m.ball(at(0.5, 0, 0.6), 4.4, CLAY, 3); m.limb(at(1.5, 0, -0.4), 3.4, at(8, 0, -1), 2.7, CLAY, 4); m.limb(at(2, 0, -2.6), 2, at(7.6, 0, -2.9), 1.7, SAND, 2.6);
  m.limb(at(-0.4, 0, 3.8), 3.6, at(3.4, 0, 4), 3.3, BONE, 5); m.stroke([at(-2, -2.6, 4.2), at(1.4, -3.4, 4.4), at(5, -2.4, 4.2)], lit(BONE, -0.3), 0.8, null, 7);      // solid bone
  for (const k of [-1, 1]) if (m.seen([0.3, k, 0.2])) { m.ball(at(3, k * 3.3, 0.6), 1.5, '#f8e8a0', 7); m.stroke([at(3.4, k * 4.5, 1), at(3.45, k * 4.5, 0.3)], '#140c10', 1.1, null, 9); m.stroke([at(7.6, k * 2.4, 0.2), at(7.8, k * 2.4, 0.1)], MUD, 1, null, 8); }
}

// ---- MULE: four legs, no head, and a laser on its back ----
const SHIN = '#62646c', GUNMETAL = '#4c4d55', BEAM = '#ff3a58';
function mule({ step = null, place = null, charge = 0, kick = 0, crouch = 0 }, m) {      // step: walking. place: stepping where it is, to keep its balance. charge: the laser, warming up
  const walks = step !== null, busy = walks || place !== null, q0 = walks ? step : place || 0, sway = place !== null ? Math.sin(q0 - 0.6) * 1.6 : 0, hz = 21 - crouch * 2 + (busy ? Math.abs(Math.cos(q0)) * 0.8 : 0), roll = sway * 0.045;
  const body = (x, y, z) => [x - kick * 1.6, y * Math.cos(roll) - z * Math.sin(roll) + sway, hz + z * Math.cos(roll) + y * Math.sin(roll) + x * (kick * 0.04)];
  for (const front of [1, -1]) for (const s of [-1, 1]) {      // corners across from each other go together. the knees point at each other, like the real thing
    const q = q0 + (front * s > 0 ? 0 : Math.PI), lift = busy ? Math.max(0, -Math.sin(q)) : 0, foot = [front * 10.5 + (walks ? Math.cos(q) * 5 : -front * lift * 1.2), s * 6.4 + (place !== null ? lift * s * 1.2 : 0), lift * (walks ? 4 : 5) + 0.9];
    const hip = body(front * 9.5, s * 5.4, -1), k = [(hip[0] + foot[0]) / 2 - front * 4.6, s * 6.4 + sway * 0.5, (hip[2] + foot[2]) / 2 + 1.6], ankle = [foot[0] + front * 1.6, foot[1], foot[2] + 4];
    m.ball(hip, 2.9, GUNMETAL, 0.8); m.limb(hip, 2.4, k, 1.7, SHELL, 0.5); m.ball(k, 1.8, TRIM, 1); m.limb(k, 1.4, ankle, 1.1, SHIN); m.limb(ankle, 0.8, foot, 0.8, CARBON); m.ball([foot[0], foot[1], foot[2] + 0.2], 1.6, CARBON, 0.2);
    m.stroke([body(front * 6, s * 5, 0.5), k], CARBON, 0.9, null, 1.2);      // the piston
  }
  // the frame, the engine, and what it's carrying
  m.limb(body(-9, 0, 0), 4.4, body(9, 0, 0), 4.6, GUNMETAL, -1); box(m, body, [-10, 9], [-4.6, 4.6], [0.6, 7], SHELL, 1);
  for (const s of [-1, 1]) {
    box(m, (x, y, z) => body(x, y + s * 6.6, z), [-7, 4.6], [-2.2, 2.2], [-2.4, 5], SHELL, 1.8);
    for (const x of [-4.4, 1.8]) m.stroke([body(x, s * 8.9, -2.4), body(x, s * 8.9, 5)], TRIM, 1.1, [0, s, 0], 3.4);
    for (const x of [-9.2, 6]) m.stroke([body(x, s * 4.7, 2), body(x, s * 4.7, 5.4)], GUNMETAL, 1, [0, s, 0], 2);
  }
  for (const y of [-2.4, 0, 2.4]) m.stroke([body(-10.1, y, 2), body(-10.1, y, 5.6)], TRIM, 1.1, [-1, 0, 0], 2.4);      // hot air out of the back
  // the laser: a short tube, in the middle of its back
  const at = (x, z) => body(x - kick * 2.6, 0, z);
  box(m, body, [-2.6, 2.2], [-1.8, 1.8], [7, 8.6], GUNMETAL, 3);
  m.limb(at(-5, 10.6), 2.2, at(5.4, 10.6), 2.2, TRIM, 5); m.stroke([at(-4.4, 12.2), at(5, 12.2)], lit(TRIM, 0.4), 0.9, null, 7);      // and the light along the top of it
  if (m.seen([1, 0, 0.2])) m.ball(at(6.8, 10.6), 1.2 + charge * 1.5, charge ? BEAM : '#c02c3c', 7);
  m.stroke([body(-10, 0, 5), body(-13, sway * 0.6, 4), body(-14.4, sway, 0.6)], CARBON, 1, null, 0.5); m.ball(body(-14.4, sway, 0), 1.1, TRIM, 0.6);      // a cable, for a tail
}

// ---- every picture ----
const pictures = [], spots = { w: SIZE, h: SIZE, ox: SIZE / 2, oy: SIZE * 0.68 }, roomy = { w: 116, h: 116, ox: 58, oy: 74 };
function film(unit, model, name, poses, tip, spot = spots) { poses.forEach((pose, n) => { for (let way = 0; way < WAYS; way++) pictures.push({ id: `${unit}-${name}${n}-${way}`, sheet: unit, ...spot, make() { const m = Model(way, tip && tip(n)); model(pose, m); return m.done(); } }); }); }
const strides = n => Array.from({ length: n }, (_, i) => ({ step: i / n * Math.PI * 2 }));
film('quarterback', quarterback, 'stand', [{}, { breathe: 0.5 }]);
film('quarterback', quarterback, 'run', strides(8));
film('quarterback', quarterback, 'throw', [{ arm: 1, lean: -1, turn: 0.3 }, { arm: 2, lean: -2, turn: 0.6 }, { arm: 3, lean: 1.6, turn: -0.35 }, { arm: 4, lean: 2.6, turn: -0.5 }]);
film('quarterback', quarterback, 'fall', [{ ball: false, arm: 3 }, { ball: false }], n => ([x, y, z]) => { const a = n ? 1.45 : 0.7; return [x * Math.cos(a) - z * Math.sin(a) + (n ? 10 : 4), y, Math.max(0.5, x * Math.sin(a) + z * Math.cos(a) + (n ? 3 : 1.5))]; });
film('firefighter', firefighter, 'stand', [{}, { breathe: 0.5 }]);
film('firefighter', firefighter, 'run', strides(8));
film('firefighter', firefighter, 'hose', [{ brace: 0.6 }, { brace: 1, shake: 0.8 }, { brace: 1, shake: -0.8 }]);
film('firefighter', firefighter, 'fall', [{ brace: 0.5 }, {}], n => ([x, y, z]) => { const a = n ? -1.4 : -0.6; return [x * Math.cos(a) - z * Math.sin(a) - (n ? 12 : 5), y, Math.max(0.5, x * Math.sin(a) + z * Math.cos(a) + (n ? 7 : 2.4))]; });
film('exterminator', exterminator, 'stand', [{}, { breathe: 0.5 }]);
film('exterminator', exterminator, 'run', strides(8));
film('exterminator', exterminator, 'spray', [{ aim: 1 }, { aim: 1, puff: 1 }]);
film('exterminator', exterminator, 'zap', [{ zap: 1 }, { zap: 2 }]);
film('exterminator', exterminator, 'set', [{ kneel: 1 }]);
film('exterminator', exterminator, 'fall', [{ aim: 0.4 }, {}], n => ([x, y, z]) => { const a = n ? -1.4 : -0.6; return [x * Math.cos(a) - z * Math.sin(a) - (n ? 12 : 5), y, Math.max(0.5, x * Math.sin(a) + z * Math.cos(a) + (n ? 6 : 2.2))]; });
for (const [id, pose] of [['trap-open', {}], ['trap-shut0', { shut: 1, glint: 1 }], ['trap-shut1', { shut: 1 }]]) pictures.push({ id, sheet: 'exterminator', ...spots, make() { const m = Model(1); trap(pose, m); return m.done(); } });
film('nurse', nurse, 'stand', [{}, { breathe: 0.5 }]);
film('nurse', nurse, 'run', strides(8));
film('nurse', nurse, 'dose', [{ dose: 0.5 }, { dose: 1 }]);
film('nurse', nurse, 'bag', [{ swing: 0 }, { swing: 1 }, { swing: 2 }]);
film('nurse', nurse, 'fall', [{ breathe: 0 }, {}], n => ([x, y, z]) => { const a = n ? -1.4 : -0.6; return [x * Math.cos(a) - z * Math.sin(a) - (n ? 12 : 5), y, Math.max(0.5, x * Math.sin(a) + z * Math.cos(a) + (n ? 5 : 2))]; });
film('compy', tiny, 'stand', [{ sway: 0 }, { sway: 1.6, look: 1.6 }, { sway: 3.2, look: -1.6 }]);
film('compy', tiny, 'run', strides(6));
film('compy', tiny, 'scratch', [{ bite: 0.25, rear: 0.35 }, { bite: 1, rear: 0.1 }, { bite: 0.6, rear: 0.25 }]);
film('compy', tiny, 'fall', [{ rear: 0.3, bite: 0.4 }, { look: 1 }], n => ([x, y, z]) => { const a = n ? 1.5 : 0.7, h = z; return [x, y * Math.cos(a) + h * Math.sin(a) - (n ? 4.4 : 2), Math.max(0.3, h * Math.cos(a) - y * Math.sin(a) + (n ? 2.1 : 1.3))]; });
film('velociraptor', velociraptor, 'stand', [{ sway: 0 }, { sway: 1.6, look: 1.6 }, { sway: 3.2, look: -1.6 }]);
film('velociraptor', velociraptor, 'run', strides(8));
film('velociraptor', velociraptor, 'bite', [{ open: 0.8, tilt: 0.14, arms: 0.3 }, { bite: 1, open: 1, arms: 0.6 }, { bite: 0.7, arms: 0.4 }]);
film('velociraptor', velociraptor, 'leap', [{ crouch: 1, arms: 0.2 }, { up: 6, tilt: 0.55, kick: 0.35, arms: 0.7, open: 0.5 }, { up: 15, tilt: 0.6, kick: 0.85, arms: 1, open: 1 }, { up: 16, tilt: 0.65, kick: 1, arms: 1, open: 1 }, { up: 8, tilt: 0.6, kick: 1, arms: 1, open: 1 }, { crouch: 0.8, arms: 0.6, open: 0.4 }]);
film('velociraptor', velociraptor, 'fall', [{ tilt: 0.4, open: 0.8, arms: 0.6 }, { look: 1, open: 0.5 }], n => ([x, y, z]) => { const a = n ? 1.5 : 0.7; return [x, y * Math.cos(a) + z * Math.sin(a) - (n ? 12 : 4), Math.max(0.5, z * Math.cos(a) - y * Math.sin(a) + (n ? 4.4 : 2.6))]; });
film('dilophosaurus', dilophosaurus, 'stand', [{ sway: 0 }, { sway: 1.6, look: 1.4 }, { sway: 3.2, look: -1.4 }]);
film('dilophosaurus', dilophosaurus, 'run', strides(8));
film('dilophosaurus', dilophosaurus, 'spit', [{ fan: 0.45, rear: 0.5 }, { fan: 1, rear: 1 }, { fan: 1, jab: 1, open: 1 }, { fan: 0.6, jab: 0.3, open: 0.3 }]);
film('dilophosaurus', dilophosaurus, 'fall', [{ fan: 0.4, rear: 0.6, open: 0.6 }, { look: 1, open: 0.5 }], n => ([x, y, z]) => { const a = n ? 1.5 : 0.7; return [x, y * Math.cos(a) + z * Math.sin(a) - (n ? 11 : 4), Math.max(0.5, z * Math.cos(a) - y * Math.sin(a) + (n ? 4.4 : 2.6))]; });
for (let n = 0; n < 4; n++) for (let way = 0; way < WAYS; way++) pictures.push({ id: `venom-${n}-${way}`, sheet: 'dilophosaurus', w: 16, h: 16, ox: 8, oy: 8, make() { const m = Model(way); venom(m, n); return { art: m.done().art }; } });
for (let n = 0; n < 4; n++) for (let way = 0; way < WAYS; way++) pictures.push({ id: `football-${n}-${way}`, sheet: 'compy', w: 16, h: 16, ox: 8, oy: 8, make() { const m = Model(way); football(m, [0, 0, 0], [1, 0, 0], n); return { art: m.done().art }; } });
const rolls = n => Array.from({ length: n }, (_, i) => ({ roll: i / n * Math.PI, bounce: i % 2 * 0.5, light: i < n / 2 }));
film('forklift', forklift, 'stand', [{}, { bounce: 0.35, light: true }, { look: 0.7 }, { look: -0.7, light: true }]);
film('forklift', forklift, 'run', rolls(4));
film('forklift', forklift, 'fork', [{ dash: -3, lean: -1.2 }, { dash: 5, lean: 1, roll: 1 }, { dash: 5, lift: 1, lean: -1.4, roll: 1, light: true }, { dash: 2, lift: 0.5 }]);
film('forklift', forklift, 'fall', [{ lean: 1, lift: 0.2 }, { light: true, lift: 0.1 }], n => ([x, y, z]) => { const a = n ? 1.45 : 0.6; return [x, y * Math.cos(a) + z * Math.sin(a) - (n ? 13 : 5), Math.max(0.4, z * Math.cos(a) - y * Math.sin(a) + (n ? 5.4 : 3))]; });
const hover = list => list.flatMap((pose, n) => [{ spin: 0.3, ...pose }, { spin: 1.1, ...pose, up: (pose.up || 0) + 0.6, light: n % 2 === 0 }]);      // two of each, so the blades never stop
film('drone', drone, 'stand', hover([{}, { up: 1.2 }]));
film('drone', drone, 'off', [{ up: -11.8, light: false }]);      // down, on top of its own box
film('drone', drone, 'run', hover([{ nose: 0.28 }]));
film('drone', drone, 'drop', hover([{ up: -2.5 }, { up: 5, load: 0 }, { up: 2, load: 0.4 }]));
film('drone', drone, 'fall', [{ up: -8, nose: 0.5, load: 0 }, { up: -25, load: 0, light: true }], n => ([x, y, z]) => { const a = n ? 2.75 : 0.9, h = z - (n ? 0 : 17); return [x, y * Math.cos(a) + h * Math.sin(a), Math.max(0.4, h * Math.cos(a) - y * Math.sin(a) + (n ? 6.5 : 15))]; });      // it lands on its back
for (let n = 0; n < 4; n++) for (let way = 0; way < WAYS; way += 2) pictures.push({ id: `package-${n}-${way}`, sheet: 'drone', w: 24, h: 24, ox: 12, oy: 12, make() { const m = Model(way), a = (n - 1.5) * 0.16; parcel(m, (x, y, z) => [x * Math.cos(a) - (z + 4.7) * Math.sin(a), y, x * Math.sin(a) + (z + 4.7) * Math.cos(a)]); return { art: m.done().art }; } });
film('brachiosaurus', brachiosaurus, 'stand', [{ sway: 0 }, { sway: 1.6, look: 1 }, { sway: 3.2, look: -1 }], null, roomy);
film('brachiosaurus', brachiosaurus, 'run', strides(6), null, roomy);
film('brachiosaurus', brachiosaurus, 'head', [{ neck: 'back' }, { neck: 'down', dip: 1 }, { neck: 'low', dip: 0.4 }], null, roomy);
film('brachiosaurus', brachiosaurus, 'tail', [{ swing: -1.2, lift: 0.3, neck: 'low' }, { swing: 0.1, neck: 'low', dip: 0.3 }, { swing: 1.2, neck: 'low', dip: 0.3 }, { swing: 0.5 }], null, roomy);
film('brachiosaurus', brachiosaurus, 'fall', [{ neck: 'back', look: 2 }, { neck: 'low', swing: 0.4 }], n => ([x, y, z]) => { const a = n ? 1.5 : 0.45; return [x, y * Math.cos(a) + z * Math.sin(a) - (n ? 18 : 6), Math.max(0.5, z * Math.cos(a) - y * Math.sin(a) + (n ? 9 : 3))]; }, roomy);
film('mule', mule, 'stand', [{}]);
film('mule', mule, 'balance', strides(6).map(({ step }) => ({ place: step })));
film('mule', mule, 'run', strides(8));
film('mule', mule, 'off', [{ crouch: 4 }]);
film('mule', mule, 'laser', [{ charge: 0.5, crouch: 0.5 }, { charge: 1, crouch: 1 }, { charge: 0.7, kick: 1, crouch: 0.6 }]);
film('mule', mule, 'fall', [{ place: 1 }, { crouch: 1 }], n => ([x, y, z]) => { const a = n ? 1.5 : 0.55; return [x, y * Math.cos(a) + z * Math.sin(a) - (n ? 17 : 6), Math.max(0.5, z * Math.cos(a) - y * Math.sin(a) + (n ? 8 : 3))]; });
// The faces on the panel: the same models, close up
for (const [unit, model, pose, x, y, z] of [['quarterback', quarterback, {}, 1.6, -18, 2.5], ['compy', tiny, {}, 4.9, -4.8, 4.2], ['velociraptor', velociraptor, {}, 8.6, -12.6, 2.1], ['dilophosaurus', dilophosaurus, {}, 10, -13, 2.1], ['forklift', forklift, {}, 0, -17.6, 2.2], ['drone', drone, { spin: 0.4 }, 0, -14, 1.2], ['brachiosaurus', brachiosaurus, {}, 20.5, -33, 1.7], ['mule', mule, {}, 0.5, -14.5, 1.05], ['firefighter', firefighter, {}, 1.4, -19.6, 2.5], ['nurse', nurse, { near: true }, 0.8, -18.4, 2.6], ['exterminator', exterminator, { near: true }, 0.4, -18.6, 2.4]]) pictures.push({ id: 'face-' + unit, sheet: unit, w: 32, h: 32, ox: 16, oy: 16, make() { const m = Model(unit === 'drone' ? 4 : unit === 'quarterback' || unit === 'firefighter' || unit === 'nurse' || unit === 'exterminator' || unit === 'forklift' ? 3 : 2); model(pose, m); const { art } = m.done(); return { art: `<rect x="-16" y="-16" width="32" height="32" fill="${unit === 'quarterback' || unit === 'firefighter' || unit === 'nurse' || unit === 'exterminator' || unit === 'forklift' ? '#28324a' : unit === 'drone' || unit === 'mule' ? '#46505e' : '#2c3a26'}"/><g transform="scale(${z}) translate(${-x} ${-y})">${art}</g>` }; } });
// The three on the menu, much bigger: each one's idle and attack, from one side. The dinosaur is on the right, so it faces the other way
for (const [unit, model, k, films] of [
  ['quarterback', quarterback, 3, { stand: [{}, { breathe: 0.5 }], throw: [{ arm: 1, lean: -1, turn: 0.3 }, { arm: 2, lean: -2, turn: 0.6 }, { arm: 3, lean: 1.6, turn: -0.35 }, { arm: 4, lean: 2.6, turn: -0.5 }] }],
  ['dilophosaurus', dilophosaurus, 2.6, { stand: [{ sway: 0 }, { sway: 1.6, look: 1.4 }, { sway: 3.2, look: -1.4 }], spit: [{ fan: 0.45, rear: 0.5 }, { fan: 1, rear: 1 }, { fan: 1, jab: 1, open: 1 }, { fan: 0.6, jab: 0.3, open: 0.3 }] }],
  ['mule', mule, 2.5, { stand: [{}], balance: strides(6).map(({ step }) => ({ place: step })), laser: [{ charge: 0.5, crouch: 0.5 }, { charge: 1, crouch: 1 }, { charge: 0.7, kick: 1, crouch: 0.6 }] }],
]) for (const name in films) films[name].forEach((pose, n) => pictures.push({ id: `big-${unit}-${name}${n}`, sheet: 'menu', w: 150, h: 130, ox: 70, oy: 104, make() { const m = Model(unit === 'dilophosaurus' ? 6 : 2); model(pose, m); const d = m.done(), big = a => `<g transform="scale(${k})">${a}</g>`; return { art: big(d.art), shadow: big(d.shadow) }; } }));
for (let n = 0; n < 4; n++) for (const [id, put] of [['football', m => football(m, [0, 0, 0], [1, 0, 0], n)], ['venom', m => venom(m, n)]]) pictures.push({ id: `big-${id}-${n}`, sheet: 'menu', w: 40, h: 40, ox: 20, oy: 20, make() { const m = Model(id === 'venom' ? 6 : 2); put(m); return { art: `<g transform="scale(2.8)">${m.done().art}</g>` }; } });

module.exports = pictures;
module.exports.models = { Model, quarterback, nurse, exterminator, forklift, mule, drone, dilophosaurus, tiny, velociraptor, brachiosaurus };
