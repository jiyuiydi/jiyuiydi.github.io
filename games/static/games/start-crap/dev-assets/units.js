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

// ---- every picture ----
const pictures = [], spots = { w: SIZE, h: SIZE, ox: SIZE / 2, oy: SIZE * 0.68 };
function film(unit, model, name, poses, tip) { poses.forEach((pose, n) => { for (let way = 0; way < WAYS; way++) pictures.push({ id: `${unit}-${name}${n}-${way}`, sheet: unit, ...spots, make() { const m = Model(way, tip && tip(n)); model(pose, m); return m.done(); } }); }); }
const strides = n => Array.from({ length: n }, (_, i) => ({ step: i / n * Math.PI * 2 }));
film('quarterback', quarterback, 'stand', [{}, { breathe: 0.5 }]);
film('quarterback', quarterback, 'run', strides(8));
film('quarterback', quarterback, 'throw', [{ arm: 1, lean: -1, turn: 0.3 }, { arm: 2, lean: -2, turn: 0.6 }, { arm: 3, lean: 1.6, turn: -0.35 }, { arm: 4, lean: 2.6, turn: -0.5 }]);
film('quarterback', quarterback, 'fall', [{ ball: false, arm: 3 }, { ball: false }], n => ([x, y, z]) => { const a = n ? 1.45 : 0.7; return [x * Math.cos(a) - z * Math.sin(a) + (n ? 10 : 4), y, Math.max(0.5, x * Math.sin(a) + z * Math.cos(a) + (n ? 3 : 1.5))]; });
film('compy', compy, 'stand', [{ sway: 0 }, { sway: 1.6, look: 1.6 }, { sway: 3.2, look: -1.6 }]);
film('compy', compy, 'run', strides(6));
film('compy', compy, 'scratch', [{ bite: 0.25, rear: 0.35 }, { bite: 1, rear: 0.1 }, { bite: 0.6, rear: 0.25 }]);
film('compy', compy, 'fall', [{ rear: 0.3, bite: 0.4 }, { look: 1 }], n => ([x, y, z]) => { const a = n ? 1.5 : 0.7, h = z; return [x, y * Math.cos(a) + h * Math.sin(a) - (n ? 7 : 3), Math.max(0.4, h * Math.cos(a) - y * Math.sin(a) + (n ? 3.4 : 2))]; });
for (let n = 0; n < 4; n++) for (let way = 0; way < WAYS; way++) pictures.push({ id: `football-${n}-${way}`, sheet: 'compy', w: 16, h: 16, ox: 8, oy: 8, make() { const m = Model(way); football(m, [0, 0, 0], [1, 0, 0], n); return { art: m.done().art }; } });
// The faces on the panel: the same models, close up
for (const [unit, model, pose, x, y, z] of [['quarterback', quarterback, {}, 1.6, -18, 2.5], ['compy', compy, {}, 7.5, -7.5, 2.7]]) pictures.push({ id: 'face-' + unit, sheet: unit, w: 32, h: 32, ox: 16, oy: 16, make() { const m = Model(unit === 'compy' ? 2 : 3); model(pose, m); const { art } = m.done(); return { art: `<rect x="-16" y="-16" width="32" height="32" fill="${unit === 'compy' ? '#2c3a26' : '#28324a'}"/><g transform="scale(${z}) translate(${-x} ${-y})">${art}</g>` }; } });
module.exports = pictures;
