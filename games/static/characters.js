'use strict';
// Stand-in for every person: a wooden artist's mannequin. It is a small 3D skeleton, posed and then
// painted as pixels, so all four directions come from the one walk. Kids are the same skeleton, smaller,
// with a big head.
//
// A look: { size, head: [from z, to z, r0, r1], thick, swing, wood, shirt, pants, sleeves, shorts }.
// Everyone in town also has initials, for the high scores, and badges for the ones they hold: a list of colors (scores.js).
// Colors are [dark, mid, light]. sleeves: long ones. shorts: bare below the knee.
const Mannequin = (() => {
  const FRAMES = 12, W = 48, H = 64, FEET = 54, LINE = '#3a2415';
  const OAK = ['#96633a', '#cc965c', '#efc88f'], BIRCH = ['#b08a5a', '#e2c08a', '#f8e4b8'], CHERRY = ['#7a4028', '#a8623e', '#cf8a5e'], WALNUT = ['#4e3222', '#76503a', '#9c7050'];
  const JEANS = ['#263a66', '#3d5a94', '#6484bc'], KHAKI = ['#7d6a48', '#a8926a', '#cdb98e'], BLACK = ['#22222c', '#3a3a48', '#5a5a6c'], GREY = ['#55565e', '#7c7e88', '#a4a6b0'], OLIVE = ['#4a5030', '#6c7448', '#949c68'], BROWN = ['#4c3426', '#70503a', '#946e52'];
  const adult = (wood, pants, ...shirt) => ({ size: 1, thick: 1, swing: 1, wood, pants, shirt, sleeves: true, head: [39.5, 42.5, 3, 3.7] });
  const adults = [
    adult(WALNUT, KHAKI, '#a8a498', '#d8d4c6', '#f6f3e8'), { ...adult(BIRCH, BLACK, '#2c5a50', '#44806f', '#70ac98'), sleeves: false },
    adult(CHERRY, GREY, '#33406a', '#4c5e92', '#7488bc'), { ...adult(OAK, OLIVE, '#94681e', '#c49236', '#e8bc64'), sleeves: false },
  ].map((look, i) => ({ ...look, initials: ['RAY', 'SAL', 'NED', 'FLO'][i] }));
  const kid = (wood, ...shirt) => ({ size: 0.68, thick: 1.15, swing: 1.3, wood, shirt, head: [41.5, 45.5, 5.2, 6] });
  const pants = [[JEANS], [BROWN, true], [KHAKI, true], [JEANS], [BLACK], [GREY, true], [JEANS, true], [OLIVE], [KHAKI], [JEANS, true]];
  const kids = [
    kid(OAK, '#5a7a1c', '#8cb42c', '#c4e070'), kid(WALNUT, '#b8862e', '#f0b83c', '#ffe08a'), kid(BIRCH, '#2f5fa8', '#4a8ae0', '#9cc8ff'), kid(CHERRY, '#2f7a4a', '#48b068', '#9ce0a0'),
    kid(WALNUT, '#8a3a90', '#c45ac8', '#eca0ec'), kid(OAK, '#1f7f86', '#38b8b8', '#98e8e0'), kid(BIRCH, '#b85424', '#f08040', '#ffc090'), kid(CHERRY, '#b8b4c0', '#e8e4ec', '#ffffff'),
    kid(OAK, '#4a4a90', '#7070c8', '#b0b0f0'), kid(WALNUT, '#b03a70', '#f060a0', '#ffa8cc'),
  ].map((look, i) => ({ ...look, pants: pants[i][0], shorts: pants[i][1], initials: ['MAX', 'KAT', 'BEN', 'LEO', 'ZOE', 'GUS', 'TED', 'DOT', 'PIP', 'IVY'][i] }));

  // Another version of someone. Whatever isn't changed stays shared, such as their initials and badges, even when those change later
  const version = (look, changes) => Object.assign(Object.create(look), { cache: {}, runner: null }, changes);
  // The colors there are for the cast, by name. Each is [dark, middle, light]
  const COLORS = {
    skin: { BIRCH, MAPLE: ['#b07c54', '#e6b488', '#ffdab6'], OAK, CHERRY, WALNUT, EBONY: ['#2a1a14', '#4a3026', '#6e4a3a'] },
    shirt: {
      RED: ['#8a2f2a', '#bc4a3c', '#e07a60'], ORANGE: ['#b85424', '#f08040', '#ffc090'], YELLOW: ['#b8862e', '#f0b83c', '#ffe08a'], LIME: ['#5a7a1c', '#8cb42c', '#c4e070'],
      GREEN: ['#2f7a4a', '#48b068', '#9ce0a0'], FOREST: ['#174a3c', '#24705a', '#4aa488'], TEAL: ['#1f7f86', '#38b8b8', '#98e8e0'], BLUE: ['#2f5fa8', '#4a8ae0', '#9cc8ff'], NAVY: ['#1c2750', '#2f3f78', '#5468a8'],
      PURPLE: ['#5a2f8a', '#8450c0', '#b48ae8'], PINK: ['#b03a70', '#f060a0', '#ffa8cc'], WHITE: ['#b8b4c0', '#e8e4ec', '#ffffff'], CHARCOAL: ['#23232e', '#3e3e50', '#6a6a84'],
    },
    pants: { JEANS, KHAKI, BROWN, OLIVE, GRAY: GREY, BLACK, WHITE: ['#a8a498', '#d8d4c6', '#f6f3e8'] },
  };
  const paints = (id, picked) => {                           // picked: { skin, shirt, pants }, by name. whatever isn't there is as it is in their story
    const of = kind => COLORS[kind][(picked || {})[kind]] || COLORS[kind][Cast[id].look[kind]];
    return { wood: of('skin'), shirt: of('shirt'), pants: of('pants') };
  };
  // The cast (cast.js), each as a grown-up and as a child in the same colors
  const cast = {};
  for (const [id, { initials, look: { shorts } }] of Object.entries(Cast)) {
    const { wood, shirt, pants } = paints(id), grown = { ...adult(wood, pants, ...shirt), id, initials };
    cast[id] = { grown, child: version(grown, { ...kid(wood, ...shirt), pants, shorts, sleeves: false }) };
  }
  // The player wears what was picked for this saved game. The others are as they are in their stories
  function dress() { for (const id in cast) for (const it of Object.values(cast[id])) Object.assign(it, paints(id, id === Save.me && Save.read('look')), { cache: {}, runner: null }); }
  dress(); Save.watch(dress);
  // Someone in other colors, at some age, to look at before they're picked
  const model = (id, picked, age) => version(cast[id][age < Today.GROWN ? 'child' : 'grown'], { ...paints(id, picked), badges: [] });
  const look = id => (Today.grown(id) ? cast[id].grown : cast[id].child), you = () => look(Save.me);      // at the age they are this year
  const running = look => look.runner || (look.runner = version(look, { run: true, swing: look.swing * 1.45 }));

  // phase: 0 to 1 through two steps, or 'stand', 'play0' to 'play2' (hands on the controls), 'cheer' (both arms up),
  // 'dismay' (both hands on the head), 'tense1' to 'tense8' (hands on the way up to cover the mouth, see tense()), 'pump0' and 'pump1' (a fist in the air), 'yes0' and 'yes1' (a fist pulled down to the hip).
  // Points are [forward, side, up] in pixels.
  const ONE_ARM = { pump0: [1.8, 2.9], pump1: [2.75, 3.1], yes0: [1.1, 2.7], yes1: [-0.7, 1.7] };     // angles from hanging straight down
  // arm: which one does those, 1 or -1.
  const TENSE = 8, tense = k => { const n = Math.round(Math.min(1, k) * TENSE); return n > 0 ? 'tense' + n : 'stand'; };      // k: how tense, 0 to 1
  function pose(look, phase, arm) {
    const moving = typeof phase === 'number' ? 1 : 0, a = moving * phase * Math.PI * 2 || 0, parts = [], fret = String(phase).startsWith('tense') ? phase.slice(5) / TENSE : 0, big = look.head[3] > 5, chin = big ? [1.7, 3.5] : [1.5, 3.8];      // chin: how the arms bend to reach the mouth. big: a kid's head, which arms have to go around
    const limb = (from, length, angle, out = 0) => [from[0] + Math.sin(angle) * length, from[1] + out, from[2] - Math.cos(angle) * length];
    const legs = [-1, 1].map(side => {
      const s = a + (side > 0 ? Math.PI : 0), thigh = 0.6 * look.swing * Math.sin(s) * moving, bend = moving * (0.12 + 0.95 * Math.max(0, Math.cos(s)));
      const hip = [0, side * 2.8, 20], knee = limb(hip, 10, thigh), ankle = limb(knee, 9, thigh - bend);
      return { hip, knee, ankle, toe: [ankle[0] + 4, ankle[1], ankle[2] - 0.5 + (bend > 0.5 ? -1 : 0)] };
    });
    const n = look.size, run = look.run && moving, air = run ? 2.5 * Math.abs(Math.sin(a)) : 0, lift = air + 1.5 / n - Math.min(...legs.map(l => Math.min(l.ankle[2], l.toe[2])));
    const up = p => [(p[0] + (run ? Math.max(0, p[2] - 20) * 0.2 : Math.max(0, p[2] - 20) * 0.1 * fret)) * n, p[1] * n, (p[2] + lift) * n];      // someone running leans into it, and leaves the ground
    const { shirt, pants, wood } = look, add = (from, to, r0, r1, color = wood) => parts.push({ from: up(from), to: up(to), r0: r0 * n * look.thick, r1: r1 * n * look.thick, color });
    for (const l of legs) { add(l.hip, l.knee, 2.7, 2.2, pants); add(l.knee, l.ankle, 2.2, look.shorts ? 1.5 : 1.8, look.shorts ? wood : pants); add(l.ankle, l.toe, 1.7, 1.4); }
    add([0, -1.5, 21], [0, 1.5, 21], 3, 3, pants);
    add([0, 0, 24], [0, 0, 25], 2.8, 2.8, shirt);
    add([0, -1.6, 31], [0, 1.6, 31], 3.9, 3.9, shirt);
    add([0, 0, 28], [0, 0, 31], 3.2, 4, shirt);
    add([0, 0, 35], [0, 0, 37], 1.5, 1.5);
    const [z0, z1, h0, h1] = look.head;
    add([0.5, 0, z0], [0, 0, z1], h0, h1);
    [-1, 1].forEach(side => {
      const s = a + (side > 0 ? 0 : Math.PI), swing = 0.55 * look.swing * Math.sin(s) * moving, shoulder = [0, side * 6, 32.5];
      const jab = phase === (side < 0 ? 'play1' : 'play2') ? 0.35 : 0;
      const alone = side === arm && ONE_ARM[phase], out = alone ? side * 3.5 : phase === 'dismay' ? side * (big ? 5.5 : 4) : side * fret;             // held away from the body, to be seen past the head
      const [upper, lower] = alone ? alone : phase === 'cheer' ? [2.6, 2.9] : phase === 'dismay' ? (big ? [2.2, 3.5] : [2, 3.9]) : fret ? [chin[0] * fret, 0.15 + (chin[1] - 0.15) * fret] : String(phase).startsWith('play') ? [0.8 - jab, 1.5 + jab] : [swing, swing + 0.15 + (run ? 1.35 : 0.35 * moving)];
      const elbow = limb(shoulder, 8, upper, out), hand = limb(elbow, 7, lower, phase === 'dismay' ? (big ? -out * 0.6 : -out) : fret ? side * -5 * fret : out / 2);
      add(shoulder, elbow, 2, 1.6, shirt); add(elbow, hand, 1.7, 1.4, look.sleeves ? shirt : wood); add(hand, limb(hand, 1.5, lower + 0.15), 1.8, 1.4);
    });
    return parts;
  }

  function paint(look, dir, phase, zoom) {
    const wide = W * zoom, tall = H * zoom, c = makeCanvas(wide, tall), g = c.getContext('2d'), image = g.createImageData(wide, tall), px = new Uint32Array(image.data.buffer), fx = Dir.dx[dir], fy = Dir.dy[dir];
    const place = ([f, s, z]) => { const x = fx * f - fy * s, y = fy * f + fx * s; return { x: (W / 2 + (x - y) * 0.8) * zoom, y: (FEET + (x + y) * 0.4 - z) * zoom, depth: x + y + z * 0.15 }; };
    const disc = (x, y, r, color) => {
      for (let j = Math.ceil(-r); j <= r; j++) {
        const half = Math.sqrt(r * r - j * j), row = Math.round(y + j), from = Math.round(x - half), to = from + Math.max(1, Math.round(half * 2));
        if (row >= 0 && row < tall) px.fill(color, row * wide + Math.max(0, from), row * wide + Math.min(wide, Math.max(0, to)));
      }
    };
    const parts = pose(look, phase, dir === 2 ? -1 : 1).map(p => ({ ...p, a: place(p.from), b: place(p.to) })).sort((p, q) => p.a.depth + p.b.depth - q.a.depth - q.b.depth);
    for (const { a, b, r0, r1, color: [dark, mid, light] } of parts) {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)) + 1;
      for (const [hex, shrink, shift] of [[dark, 0, 0], [mid, 0.6, -0.5], [light, 1.5, -0.9]]) {
        const rgb = parseInt(hex.slice(1), 16), color = (0xff000000 | (rgb & 255) << 16 | rgb & 0xff00 | rgb >> 16) >>> 0;
        for (let i = 0; i <= n; i++) {
          const k = i / n, r = (r0 + (r1 - r0) * k - shrink) * zoom;
          if (r > 0.3) disc(a.x + (b.x - a.x) * k + shift * zoom, a.y + (b.y - a.y) * k + shift * zoom, r, color);
        }
      }
    }
    g.putImageData(image, 0, 0);
    return outlined(c, LINE);
  }

  function draw(g, look, x, y, dir, phase, lift = 0, zoom = 1) {      // zoom: painted again at that size, not stretched
    const walks = typeof phase === 'number', frame = walks ? Math.floor((phase % 1) * FRAMES) : phase, key = dir + ':' + frame + ':' + zoom, cache = look.cache || (look.cache = {});
    if (!cache[key]) cache[key] = paint(look, dir, walks ? frame / FRAMES : phase, zoom);
    shadow(g, x, y, Math.round(9 * look.size * zoom));
    g.drawImage(cache[key], x - W / 2 * zoom, y - (FEET + lift) * zoom);
    if (look.badges && look.badges.length) pin(g, look, x, y - lift * zoom, zoom);
  }
  // Sewn on the shirt, front and back, so they show while someone is playing
  function pin(g, look, x, y, zoom) {
    const list = look.badges, r = (c, i, j, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x + i * zoom), Math.round(y + j * zoom), Math.ceil(w * zoom), Math.ceil(h * zoom)); }, top = -Math.round(33 * look.size);
    list.slice(0, 9).forEach((color, n) => {
      const many = Math.min(3, list.length - Math.floor(n / 3) * 3), i = n % 3 * 3 - (many * 3 - 1) / 2, j = top + Math.floor(n / 3) * 3;
      r('#3a2415', i - 0.5, j - 0.5, 3, 3); r(color, i, j, 2, 2); r('#fff3b0', i, j, 1, 1);
    });
  }
  return { draw, tense, COLORS, cast, dress, model, look, you, running, adults, kids };      // cast: who they are, for the scores. look(id), you(): how they look this year
})();

function shadow(g, x, y, r) {
  g.fillStyle = 'rgba(16,16,40,.28)';
  for (let j = -Math.ceil(r / 2); j <= r / 2; j++) { const half = Math.round(Math.sqrt(Math.max(0, r * r - 4 * j * j))); g.fillRect(x - half, y + j, half * 2, 1); }
}

function outlined(c, color) {                        // a copy with a one pixel line around the shape
  const out = makeCanvas(c.width, c.height), g = out.getContext('2d');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(c, dx, dy);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0);
  return out;
}

// GOAT hops along behind. Each hop spins it into the next form. Standing still, it keeps the one it has.
// It isn't there until the player meets it in the bedroom (places/home.js). Before the year that happened, it isn't there either.
const Goat = (() => {
  const SIZE = 18;
  const form = paint => {
    const c = makeCanvas(SIZE, SIZE), g = c.getContext('2d');
    const r = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    paint(r);
    for (const x of [5, 10]) { r('#fff', x, 7, 3, 4); r('#101018', x + 1, 8, 2, 2); }
    return outlined(c, '#101018');
  };
  const round = (r, color, cx, cy, radius) => {
    for (let j = -radius; j < radius; j++) { const half = Math.round(Math.sqrt(radius * radius - (j + 0.5) ** 2)); r(color, cx - half, cy + j, half * 2, 1); }
  };
  const forms = [
    form(r => { r('#3b4b74', 2, 2, 14, 14); r('#5a6da0', 2, 2, 14, 1); r('#f0e6c8', 4, 3, 10, 3); r('#d9604c', 4, 3, 10, 1); r('#202a48', 8, 12, 2, 4); }),          // floppy disk
    form(r => { r('#8d8a94', 2, 2, 14, 12); r('#b9b6c0', 2, 2, 14, 1); r('#e8a53c', 4, 4, 10, 8); r('#5f5c68', 4, 14, 10, 2); for (let x = 5; x < 14; x += 2) r('#e8c860', x, 14, 1, 2); }),   // cartridge
    form(r => { round(r, '#c9d4e8', 9, 9, 8); r('#f2b8d8', 3, 4, 4, 2); r('#b8f0d0', 11, 12, 4, 2); r('#fff', 4, 13, 3, 1); r('#8fb8f0', 11, 3, 3, 2); round(r, '#7d88a8', 9, 13, 2); }),      // CD-ROM
  ];
  function draw(g, x, y, hops, k, time, high = 0) {  // high: off the ground, on top of the hop
    const spin = Math.max(0.15, Math.abs(Math.cos(k * Math.PI))), art = forms[(k < 0.5 ? hops + forms.length - 1 : hops) % forms.length];
    const w = Math.round(SIZE * spin), up = Math.round(Math.sin(k * Math.PI) * 9) + Math.round(high), h = SIZE + (k < 1 ? 0 : Math.round(Math.sin(time * 3) * 0.6));
    shadow(g, x, y, 6);
    for (let j = 0; j < h; j++) {                    // a soft body: every row sways a little on its own
      const sway = Math.round(Math.sin(time * 5 + j * 0.45) * 0.8);
      g.drawImage(art, 0, Math.floor(j * SIZE / h), SIZE, 1, x - (w >> 1) + sway, y - h - up + j + 1, w, 1);
    }
  }
  return { draw, meet: () => Today.did({ did: 'goat' }), get met() { return Today.world.you.goat; } };
})();
