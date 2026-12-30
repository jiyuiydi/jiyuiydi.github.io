'use strict';
// The giants. Each is a skeleton that moves between poses, dressed in shapes that are shaded and outlined a pixel at a time.
//
//   PavementPuncher.giants[id] = { name, moves: { punch, kick, special }, speed, draw(g, x, y, face, action, t, more) }
//   x, y: between the feet, on the ground. face: 1 to the right, -1 to the left. action: one of ACTIONS, t seconds in
//   moves are { hit: when it lands, over: when it's done }
//
// A pose says where the joints are, facing right, from between the feet: hip, chest (between the shoulders), head, hands hf and hb, and feet ff and fb.
// f is the front one, nearest to us, and b is the back one. The elbows and knees work themselves out.
(() => {
  const W = 168, H = 144, OX = 84, OY = 128, px = new Uint32Array(W * H), canvas = makeCanvas(W, H), image = new ImageData(new Uint8ClampedArray(px.buffer), W, H);
  const known = {}, ink = c => known[c] || (known[c] = (0xff000000 | parseInt(c.slice(5, 7), 16) << 16 | parseInt(c.slice(3, 5), 16) << 8 | parseInt(c.slice(1, 3), 16)) >>> 0);
  const noise = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  let face = 1, line = '#1a1420';

  // ---- shapes ----
  // at(x, y) -> a color, or nothing where the shape isn't. Around it goes a dark line, over whatever is behind
  function shape(x0, y0, x1, y1, at, edge = line) {
    x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; x1 = Math.ceil(x1) + 1; y1 = Math.ceil(y1) + 1;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, mask = new Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) mask[j * w + i] = at(x0 + i, y0 + j);
    const is = (i, j) => i >= 0 && j >= 0 && i < w && j < h && mask[j * w + i];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x0 + i + OX, Y = y0 + j + OY; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const c = mask[j * w + i];
      if (c) px[Y * W + X] = ink(c); else if (edge && (is(i - 1, j) || is(i + 1, j) || is(i, j - 1) || is(i, j + 1))) px[Y * W + X] = ink(edge);
    }
  }
  const tone = (ramp, k) => ramp[clamp(Math.round(k), 0, ramp.length - 1)];      // a ramp goes from light to dark
  // A limb, thicker at one end. mark(along, across, x, y) -> a color, or how much darker
  function limb([ax, ay], ra, [bx, by], rb, ramp, mark) {
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1, R = Math.max(ra, rb), size = Math.sqrt(len);
    shape(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, (x, y) => {
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / len, 0, 1), r = ra + (rb - ra) * t, ex = x - ax - dx * t, ey = y - ay - dy * t;
      if (ex * ex + ey * ey > r * r) return null;
      const m = mark ? mark(t * size, (ex * dy - ey * dx) / size, x, y) : 0;
      return typeof m === 'string' ? m : tone(ramp, (ramp.length - 1) / 2 + (ex * 0.55 + ey * 0.8) / r * ramp.length * 0.55 + (m || 0));
    });
  }
  const ball = (p, r, ramp, mark) => limb(p, r, p, r, ramp, mark);
  // A box, turned by an angle. mark(u, v) from its middle, u toward the way it faces
  function box([cx, cy], w, h, angle, ramp, mark, round = 1) {
    const c = Math.cos(angle * face), s = Math.sin(angle * face), R = (w + h) / 2 + 1;
    shape(cx - R, cy - R, cx + R, cy + R, (x, y) => {
      const u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c, a = Math.abs(u), b = Math.abs(v);
      if (a > w / 2 || b > h / 2 || a + b > (w + h) / 2 - round) return null;
      const m = mark ? mark(u * face, v) : 0;
      return typeof m === 'string' ? m : tone(ramp, v < 1.5 - h / 2 ? 0 : v > h / 2 - 2.5 ? 3 : (u > w / 2 - 2.5 ? 2 : 1) + (m || 0));
    });
  }
  // A flat cloud of leaves, the way bonsai are cut
  function leaves([cx, cy], rx, ry, seed, sway = 0) {
    cx += sway;
    shape(cx - rx - 2, cy - ry - 2, cx + rx + 2, cy + ry + 2, (x, y) => {
      const u = (x - cx) / rx, v = (y - cy) / (y < cy ? ry : ry * 0.6), a = Math.atan2(v, u), edge = 1 + 0.1 * Math.sin(a * 7 + seed) + 0.07 * Math.sin(a * 13 + seed * 3);
      if (u * u + v * v > edge * edge) return null;
      const gx = Math.floor((x - Math.round(cx) + (Math.floor((y - Math.round(cy)) / 3) % 2 ? 2 : 0)) / 4), gy = Math.floor((y - Math.round(cy)) / 3), clump = noise(gx + seed, gy);
      return tone(GREEN, 1.9 + v * 1.7 + u * 0.5 + (clump - 0.5) * 1.8);
    }, '#12261c');
  }
  // Where the elbow or the knee goes, between a and b
  function bend([ax, ay], [bx, by], l1, l2, way) {
    const dx = bx - ax, dy = by - ay, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.1, l1 + l2 - 0.1), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * way * face, n = Math.hypot(dx, dy) || 1;
    const ux = dx / n, uy = dy / n;
    return { mid: [ax + ux * k - uy * h, ay + uy * k + ux * h], end: [ax + ux * d, ay + uy * d] };
  }

  // ---- how they move ----
  const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map(n => [n, [a[n][0] + (b[n][0] - a[n][0]) * k, a[n][1] + (b[n][1] - a[n][1]) * k]]));
  const EASE = { out: k => 1 - (1 - k) ** 3, in: k => k ** 3, soft: k => k * k * (3 - 2 * k) };
  // keys: [[when, pose, how it gets there], ...]
  function play(keys, t) {
    let n = 0; while (n < keys.length - 1 && t >= keys[n + 1][0]) n++;
    if (n === keys.length - 1) return keys[n][1];
    const [from, a] = keys[n], [to, b, ease = 'soft'] = keys[n + 1];
    return mix(a, b, EASE[ease](clamp((t - from) / (to - from), 0, 1)));
  }
  const shift = (pose, x, y, only = Object.keys(pose)) => Object.fromEntries(Object.entries(pose).map(([n, p]) => [n, only.includes(n) ? [p[0] + x, p[1] + y] : p]));
  const BODY = ['hip', 'chest', 'head', 'hf', 'hb'];

  function giant({ name, stand, poses, moves, speed, dress, breath, stride, ...rest }) {
    const P = Object.fromEntries(Object.entries(poses).map(([n, p]) => [n, { ...stand, ...p }]));
    const { punch, kick, special } = moves, stay = t => shift(stand, 0, Math.sin(t * breath) * 1.4, BODY);
    const jab = p => t => play([[0, stand], [punch.hit * 0.55, P.cock, 'out'], [punch.hit, P[p], 'in'], [punch.hit + 0.07, P[p]], [punch.over, stand]], t);
    const actions = {
      stand: stay,
      walk(t) {                                              // a foot goes forward in the air and back on the ground. stride is speed / 8.3, so it does not slide
        const a = t * stride, foot = b => [-Math.cos(b) * 13, Math.min(0, -Math.sin(b) * 8)];
        return { ...shift(stand, 2, Math.abs(Math.sin(a)) * 2 - 1, BODY), ff: foot(a), fb: foot(a + Math.PI) };
      },
      hop: t => shift({ ...stand, ff: [8, -3], fb: [-8, -5] }, 0, -Math.sin(clamp(t / 0.16, 0, 1) * Math.PI) * 9),
      punch: jab('punch'), cross: jab('cross'),
      kick: t => play([[0, stand], [kick.hit * 0.45, P.chamber, 'out'], [kick.hit * 0.75, P.raise, 'out'], [kick.hit, P.kick, 'in'], [kick.hit + 0.14, P.kick], [kick.over, stand]], t),
      special: t => play([[0, stand], [0.16, P.gather, 'out'], [special.hit - 0.12, shift(P.gather, 0, -1)], [special.hit, P.strike, 'in'], [special.over - 0.25, P.strike], [special.over, stand]], t),
      hurt: t => play([[0, P.hurt], [0.22, P.hurt], [0.4, stand]], t),
      ko: t => play([[0, P.hurt], [0.35, shift(P.ko, 0, -14)], [0.6, P.ko, 'in'], [0.72, shift(P.ko, 0, -3), 'out'], [0.84, P.ko, 'in']], t),
      bow: t => play([[0, stand], [0.3, P.salute], [0.6, P.bow], [1.05, P.bow], [1.35, stand]], t),
      win: t => shift(play([[0, stand], [0.35, P.win, 'out']], t), 0, Math.sin(t * breath) * 0.8, BODY),
    };
    // more: { white: drawn all in white, for the moment it's hit. fist: false while it's somewhere else }
    function draw(g, x, y, way, action, t, more = {}) {
      px.fill(0); face = way;
      const pose = Object.fromEntries(Object.entries(actions[action](t)).map(([n, p]) => [n, [p[0] * way, p[1]]]));
      dress(pose, t, action, more);
      if (more.white) for (let i = 0; i < px.length; i++) if (px[i]) px[i] = 0xffffffff;
      canvas.getContext('2d').putImageData(image, 0, 0);
      g.drawImage(canvas, Math.round(x) - OX, Math.round(y) - OY);
    }
    return { name, moves, speed, draw, ...rest };
  }

  // ---- Master Twig: a bonsai as tall as a building. Monks practiced on its trunk for hundreds of years, and it was paying attention ----
  const BARK = ['#c89a6a', '#a5744a', '#7d5236', '#5a3828', '#3e2620'], GREEN = ['#a8dc6a', '#6cb850', '#3f9148', '#256a42', '#17463a'], GLAZE = ['#a8e4ec', '#4aa8c8', '#2c78a8', '#1c4c7c'], MOSS = ['#f4f6e8', '#d4dcc4', '#a4b498'], CLOTH = ['#ffc060', '#f08a30', '#c05a20'];
  const bark = (along, across) => (Math.abs(across + Math.sin(along * 0.45) * 1.3) % 3.4 < 0.8 ? 1.1 : 0) + (noise(Math.floor(along / 3), Math.floor(across / 2)) > 0.8 ? -0.7 : 0);
  function twig(p, t, action, { charge = 0 }) {
    const f = face, add = ([x, y], dx, dy) => [x + dx * f, y + dy], sway = Math.sin(t * 2.2) * 0.8;
    const arm = (from, to, big) => {
      const { mid, end } = bend(from, to, 19, 19, 1), palm = action === 'stand' || action === 'walk' || action === 'win' || action === 'special';
      const dx = end[0] - mid[0], dy = end[1] - mid[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
      limb(from, 5, mid, 4, BARK, bark); limb(mid, 4.2, end, 3.4, BARK, bark);
      leaves([mid[0] - ux * 2, mid[1] - uy * 2 - 4], big ? 8 : 7, 4.5, big ? 3 : 8, sway * 0.5);
      if (palm) for (const a of [-0.75, -0.25, 0.25, 0.7]) { const c = Math.cos(a), s = Math.sin(a); limb(end, 1.7, [end[0] + (ux * c - uy * s) * 7, end[1] + (uy * c + ux * s) * 7], 0.8, BARK); }
      else ball([end[0] + ux * 2, end[1] + uy * 2], 5, BARK, (_, __, x, y) => ((x + y) % 4 === 0 ? 1 : 0));
    };
    const leg = (from, to) => {
      const { mid, end } = bend(from, to, 17, 17, (to[0] - from[0]) * f < -6 ? 1 : -1);      // in a horse stance the knees go apart
      for (const d of [-7, 0, 8]) limb([end[0], end[1] - 4], 3, [end[0] + d * f, end[1] - 0.5], 1.3, BARK);      // roots, for toes
      limb(from, 6, mid, 5, BARK, bark); limb(mid, 5, [end[0], end[1] - 4], 3.8, BARK, bark);
    };
    const top = add(p.head, 0, 0), waist = [(p.hip[0] + p.chest[0]) / 2 - 3 * f, (p.hip[1] + p.chest[1]) / 2];
    leaves(add(top, -13, -9), 14, 7, 5, sway);                 // the branch at the back
    arm(add(p.chest, -5, 0), p.hb, false); leg(add(p.hip, -4, 1), p.fb);
    limb(p.hip, 9, waist, 8, BARK, bark); limb(waist, 8, p.chest, 9.5, BARK, bark);
    limb(p.chest, 9, top, 7.5, BARK, bark);
    for (const [i, j] of [[-3, 5], [1, 8], [-1, 12], [4, 11], [-4, 16], [2, 17]]) { const at = add(p.chest, i, j - 3); shape(at[0], at[1], at[0] + 1, at[1] + 1, (x, y) => (x <= at[0] + 1 && x >= at[0] && y >= at[1] && y <= at[1] + 1 ? '#2a1814' : null), null); }      // where they practiced
    const from = add(p.chest, -8, -3), to = add(p.hip, 8, -6); limb(from, 3, to, 3.4, CLOTH, along => (along % 6 < 1 ? 1 : 0));      // a monk's sash
    leg(add(p.hip, 4, 1), p.ff);
    const [hx, hy] = p.hip;                                    // the pot it broke out of. it kept it on
    shape(hx - 15, hy - 7, hx + 15, hy + 8, (x, y) => {
      const v = y - hy, u = (x - hx) * f, wide = v < -3 ? 14.5 : 13 - (v + 3) * 0.35, low = 5 + [0, 2, -2, 1, -3, 2, 0, -1][Math.floor((u + 16) / 4) % 8];
      if (v < -7 || v > low || Math.abs(u) > wide) return null;
      return v < -3 ? tone(GLAZE, v < -5 ? 0 : 1) : tone(GLAZE, 1.2 + (x - hx) / 9 + (Math.floor(u / 5 + v / 4) % 3 === 0 ? -0.8 : 0));
    }, '#0e2440');
    // The face, with the eyebrows of someone who has seen it all
    const e = add(top, 3, 0), dot = (dx, dy, w, h, c) => { const [x, y] = add(e, dx, dy).map(Math.round); shape(x, y, x + w, y + h, (a, b) => (a >= x && a < x + w && b >= y && b < y + h ? c : null), null); }, pain = action === 'hurt' || action === 'ko', shut = action === 'bow' || action === 'win' || t % 3.4 < 0.1 || action === 'special' && t < 0.4;
    dot(f > 0 ? -5 : -3, -1, 3, 3, '#1c100c'); dot(f > 0 ? 2 : 5, -1, 3, 3, '#1c100c');
    if (!shut) { dot(f > 0 ? -4 : -3, pain ? -1 : 0, 1, 1, charge ? '#d8ff80' : '#ffffff'); dot(f > 0 ? 3 : 4, pain ? -1 : 0, 1, 1, charge ? '#d8ff80' : '#ffffff'); }
    limb(add(e, 1, 2), 2, add(e, 6, 4), 1.4, BARK);            // a broken twig for a nose
    const blow = clamp((p.chest[0] - p.hip[0]) * f, -8, 14) * -0.35 + Math.sin(t * 3) * 1.2;
    limb(add(e, 1, 7), 3.4, add(e, 2 + blow, 19), 0.8, MOSS, (_, across) => (Math.abs(across) % 2 < 0.7 ? 1 : 0));
    limb(add(e, -2, -3), 1.6, add(e, -8 + blow * 0.4, 1), 0.8, MOSS); limb(add(e, 3, -3), 1.6, add(e, 9 + blow * 0.4, 0), 0.8, MOSS);
    leaves(add(top, 13, -10), 12, 6, 9, sway); leaves(add(top, -1, -13), 19, 9, 1, sway * 1.2); leaves(add(top, 2, -22), 12, 7, 6, sway * 1.6);
    arm(add(p.chest, 5, 1), p.hf, true);
  }

  // ---- Recess: a robot three kids built from a school bus and most of a playground. One has the arms, one the legs, and one the instructions ----
  const BUS = ['#ffe678', '#f8bc28', '#d08a18', '#9a5c14'], BLUE = ['#90c8ff', '#4088e0', '#2860b0', '#1c4080'], STEEL = ['#f0f4f8', '#b4bcc8', '#808898', '#545a70'], RUBBER = ['#ff9a88', '#e84838', '#b82830', '#7c1828'], WHITE = ['#ffffff', '#e8e8f0', '#b8b8c8', '#8888a0'];
  function recess(p, t, action, { fist = true, charge = 0 }) {
    const f = face, add = ([x, y], dx, dy) => [x + dx * f, y + dy], angle = (a, b) => Math.atan2(b[1] - a[1], (b[0] - a[0]) * f), half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const tilt = Math.atan2((p.chest[0] - p.hip[0]) * f, p.hip[1] - p.chest[1]) * 0.85;
    const glove = (at, way) => { ball(at, 8, RUBBER, (_, __, x, y) => { const u = (x - at[0]) * f, v = y - at[1]; return u > -5 && u < -2 && v < -4 ? '#ffd8d0' : Math.abs(v - 2) < 0.6 && u > -3 ? 1.2 : 0; }); limb([at[0] - way[0] * 7, at[1] - way[1] * 7], 4, [at[0] - way[0] * 8, at[1] - way[1] * 8], 4, WHITE); };
    const arm = (from, to, hand) => {
      const { mid, end } = bend(from, to, 18, 18, 1), a = angle(mid, end), way = [Math.cos(a) * f, Math.sin(a)];
      limb(from, 3.4, mid, 3.4, STEEL, along => (along % 4 < 1.4 ? 1.3 : 0));      // a bendy pipe
      box(half(mid, end), 17, 10, a, BLUE, (u, v) => (Math.abs(u + 3) < 1.2 ? 2 : Math.abs(v) < 1 && u > 0 ? -1 : 0));
      ball(mid, 4, STEEL); if (hand) glove(end, way);
    };
    const leg = (from, to) => {
      const { mid, end } = bend(from, to, 17, 17, -1), ankle = [end[0], end[1] - 6], a = angle(mid, ankle);
      limb(from, 4, mid, 4, STEEL, along => (along % 4 < 1.4 ? 1.3 : 0));
      box(half(mid, ankle), Math.hypot(ankle[0] - mid[0], ankle[1] - mid[1]) + 5, 11, a, BLUE, (u, v) => (Math.abs(u - 2) < 1.2 ? 2 : 0));
      ball(mid, 4.4, BUS);
      const lift = end[1] < -8 ? -0.5 : 0, toe = add(end, 4, -4);      // sneakers. they're the biggest ones ever made
      box(toe, 21, 9, lift, RUBBER, (u, v) => (v > 1.5 ? '#ffffff' : u > 5 ? '#f4f4f8' : u > -4 && u < 4 && v < 0 && Math.floor(u) % 2 === 0 ? '#ffffff' : 0), 3);
    };
    const flow = Math.sin(t * 7) * 2, back = clamp((p.chest[0] - p.hip[0]) * f, -10, 14);
    limb(add(p.head, -6, -3), 1.8, add(p.head, -18 - back * 0.3, -1 + flow), 1.4, RUBBER); limb(add(p.head, -6, -2), 1.8, add(p.head, -15 - back * 0.3, 4 - flow), 1.2, RUBBER);      // the ends of the headband
    arm(add(p.chest, -13, 0), p.hb, true); leg(add(p.hip, -6, 0), p.fb);
    box(p.hip, 22, 10, tilt * 0.4, STEEL, u => (Math.abs(u) % 6 < 1 ? 1 : 0));
    leg(add(p.hip, 6, 0), p.ff);
    // The front of the bus
    const blink = Math.floor(t * (charge ? 12 : 3)) % 2, mood = action === 'hurt' || action === 'ko' ? 'oh' : action === 'stand' || action === 'walk' || action === 'bow' ? 'calm' : 'loud';
    const kids = [['#5a3a24', '#2c1c14'], ['#f0c090', '#a84820'], ['#c08050', '#1c1410']];
    box(add(p.chest, 0, 2), 40, 32, tilt, BUS, (u, v) => {
      if (v < -11) { if (Math.abs(u) > 14 && Math.abs(u) < 18) return (u > 0) === !!blink ? '#ff4838' : '#7c2020'; if (Math.abs(u) < 13 && v > -15) return '#1c1a28'; return 0; }
      if (Math.abs(u) < 17.5 && v > -10 && v < 2) {            // the windshield, and who's behind it
        if (Math.abs(u) > 16.5 || v < -9 || v > 1) return '#1c1a28';
        const n = Math.floor((u + 17) / 11.4), x = u + 17 - n * 11.4 - 5.7, y = v + 3 + (mood === 'loud' ? Math.sin(t * 20 + n * 2) : 0), [skin, hair] = kids[clamp(n, 0, 2)];
        if (Math.abs(x) < 3.6 && y > -4.4) {
          if (y < -2.2 || n === 1 && Math.abs(x) > 2.8) return hair;
          if (y > -1.2 && y < 0.3 && Math.abs(Math.abs(x) - 1.6) < 0.6) return '#100c14';
          if (y > 1.4 && y < (mood === 'calm' ? 2.4 : 3.6) && Math.abs(x) < (mood === 'oh' ? 1 : 1.7)) return mood === 'calm' ? '#a03030' : '#601018';
          return skin;
        }
        return (u + v) % 13 < 2 && (u + v) % 13 > 0 ? '#c8f0ff' : '#4a88b0';
      }
      if (v > 3 && v < 11 && Math.abs(Math.abs(u) - 14) < 3.4) return Math.abs(v - 7) < 2 && Math.abs(Math.abs(u) - 14) < 2 ? '#fffbd0' : '#d8dce8';
      if (v > 4 && v < 11 && Math.abs(u) < 9) return Math.floor(v) % 2 ? '#1c1a28' : '#5a5464';
      return v > 12.5 ? '#2a2630' : 0;
    }, 3);
    box(add(p.hip, -1, -5), 26, 4, tilt * 0.6, WHITE); limb(add(p.hip, 3, -4), 1.6, add(p.hip, 6 + flow * 0.4, 6), 1.3, WHITE); limb(add(p.hip, 2, -4), 1.6, add(p.hip, 0 + flow * 0.3, 5), 1.3, WHITE);      // a white belt. they're new at this
    // The head is a bucket
    box(p.head, 19, 15, tilt * 0.6, STEEL, (u, v) => (v > -5.5 && v < -1.5 ? (u > 6 ? 2 : '#e84838') : v > 0 && v < 4.5 && u > -4 ? (Math.abs(u - 0) < 1.6 || Math.abs(u - 6) < 1.6 ? (action === 'ko' ? '#305060' : '#ffffff') : '#38c8e8') : 0), 2);
    limb(add(p.head, -4, -8), 1, add(p.head, -8, -17 + flow * 0.3), 0.7, STEEL); ball(add(p.head, -8, -18 + flow * 0.3), 2.2, BUS);
    arm(add(p.chest, 15, 0), p.hf, fist);
    const sign = add(p.chest, 21, -8); shape(sign[0] - 8, sign[1] - 8, sign[0] + 8, sign[1] + 8, (x, y) => { const a = Math.abs(x - sign[0]), b = Math.abs(y - sign[1]); return a > 7 || b > 7 || a + b > 10 ? null : a > 6 || b > 6 || a + b > 9 ? '#ffffff' : '#d02830'; });      // its stop sign, for a shoulder
    shape(sign[0] - 4, sign[1] - 1, sign[0] + 4, sign[1] + 1, (x, y) => (Math.abs(x - sign[0]) < 5 && Math.abs(y - sign[1]) < 1.5 ? '#ffffff' : null), null);
  }

  PavementPuncher.giants = {
    twig: giant({
      name: 'MASTER TWIG', is: 'A GIANT BONSAI. WE KNOW.', style: 'SHAOLIN', speed: 58, breath: 2, stride: 7, dress: twig, calls: 'HUNDRED YEAR ROOTS!',
      about: ['MONKS TRAINED ON ITS TRUNK', 'FOR 500 YEARS. IT TOOK NOTES.'],
      moves: { punch: { hit: 0.13, over: 0.37 }, kick: { hit: 0.36, over: 0.74 }, special: { hit: 0.75, over: 1.35 } },
      stand: { hip: [0, -25], chest: [0, -47], head: [3, -62], hf: [28, -53], hb: [2, -37], ff: [19, 0], fb: [-19, 0] },
      poses: {
        cock: { hip: [-3, -22], chest: [-5, -44], head: [-2, -58], hf: [2, -44], hb: [-14, -40] },
        punch: { hip: [7, -17], chest: [15, -33], head: [21, -46], hf: [33, -4], hb: [-6, -30], ff: [22, 0], fb: [-20, 0] },
        cross: { hip: [8, -18], chest: [16, -34], head: [21, -47], hb: [34, -4], hf: [0, -36], ff: [20, 0], fb: [-20, 0] },
        chamber: { hip: [-4, -18], chest: [-8, -38], head: [-8, -53], hf: [-22, -44], hb: [-26, -30], ff: [4, -8] },
        raise: { hip: [-6, -15], chest: [-13, -34], head: [-14, -49], hf: [-30, -40], hb: [-26, -8], ff: [14, -14], fb: [-14, 0] },
        kick: { hip: [2, -13], chest: [-10, -30], head: [-10, -45], hf: [14, -46], hb: [-26, -2], ff: [36, -2], fb: [-12, 0] },
        gather: { hip: [-3, -33], chest: [-3, -55], head: [0, -70], hf: [30, -72], hb: [-34, -72], ff: [9, -26], fb: [-4, 0] },
        strike: { hip: [2, -16], chest: [9, -32], head: [14, -46], hf: [30, -2], hb: [16, -2], ff: [22, 0], fb: [-22, 0] },
        hurt: { hip: [-4, -24], chest: [-12, -44], head: [-16, -58], hf: [10, -66], hb: [-34, -58], ff: [16, -6] },
        ko: { hip: [-4, -9], chest: [-24, -12], head: [-39, -13], hf: [-14, -3], hb: [-34, -30], ff: [24, -8], fb: [22, 0] },
        salute: { hf: [16, -46], hb: [14, -44], ff: [6, 0], fb: [-6, 0], hip: [0, -29], chest: [0, -51], head: [3, -66] },
        bow: { hf: [22, -38], hb: [20, -36], ff: [6, 0], fb: [-6, 0], hip: [-4, -28], chest: [9, -44], head: [20, -52] },
        win: { hip: [-3, -33], chest: [-3, -55], head: [0, -70], hf: [30, -74], hb: [-34, -74], ff: [9, -26], fb: [-4, 0] },
      },
    }),
    recess: giant({
      name: 'RECESS', is: 'THREE KIDS DRIVE IT. MOSTLY.', style: 'KARATE, BY VIDEOTAPE', speed: 74, breath: 6, stride: 9, dress: recess, calls: 'FOUR SQUARE ROCKET!',
      about: ['BUILT FROM A SCHOOL BUS', 'AND MOST OF A PLAYGROUND.'],
      moves: { punch: { hit: 0.1, over: 0.31 }, kick: { hit: 0.38, over: 0.72 }, special: { hit: 0.7, over: 1.45 } },
      stand: { hip: [0, -29], chest: [1, -51], head: [4, -76], hf: [30, -52], hb: [16, -44], ff: [14, 0], fb: [-14, 0] },
      poses: {
        cock: { hip: [-2, -28], chest: [-3, -50], head: [-1, -75], hf: [12, -50], hb: [-8, -46] },
        punch: { hip: [5, -20], chest: [11, -38], head: [20, -61], hf: [37, -8], hb: [-10, -36], ff: [20, 0], fb: [-20, 0] },
        cross: { hip: [6, -20], chest: [14, -37], head: [22, -60], hb: [32, -7], hf: [18, -46], ff: [18, 0], fb: [-20, 0] },
        chamber: { hip: [-3, -31], chest: [-7, -52], head: [-7, -77], hf: [18, -58], hb: [-20, -44], ff: [12, -30], fb: [-6, 0] },
        raise: { hip: [-3, -32], chest: [-12, -51], head: [-16, -75], hf: [14, -46], hb: [-34, -50], ff: [22, -56], fb: [-6, 0] },
        kick: { hip: [8, -25], chest: [4, -46], head: [6, -71], hf: [22, -62], hb: [-28, -48], ff: [33, 0], fb: [-16, 0] },
        gather: { hip: [-6, -24], chest: [-9, -45], head: [-9, -70], hf: [-8, -38], hb: [22, -56], ff: [16, 0], fb: [-20, 0] },
        strike: { hip: [6, -23], chest: [10, -44], head: [16, -68], hf: [46, -34], hb: [-20, -40], ff: [22, 0], fb: [-20, 0] },
        hurt: { hip: [-4, -29], chest: [-10, -50], head: [-16, -74], hf: [14, -74], hb: [-36, -66], ff: [16, -8] },
        ko: { hip: [0, -10], chest: [-20, -17], head: [-43, -13], hf: [-6, -6], hb: [-38, -40], ff: [26, -4], fb: [22, 0] },
        salute: { hf: [20, -36], hb: [-18, -34], ff: [6, 0], fb: [-6, 0], hip: [0, -33], chest: [0, -55], head: [3, -80] },
        bow: { hf: [22, -28], hb: [-8, -30], ff: [6, 0], fb: [-6, 0], hip: [-5, -32], chest: [8, -50], head: [24, -68] },
        win: { hip: [0, -31], chest: [0, -53], head: [2, -78], hf: [22, -88], hb: [-22, -36], ff: [12, 0], fb: [-12, 0] },
      },
    }),
  };
  PavementPuncher.noise = noise;
})();
