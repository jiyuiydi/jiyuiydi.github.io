'use strict';
// Start Crap: what you see and hear, and giving orders.
// The arrow is the joystick's. SELECT picks whoever is under it. GO sends them there, sets them on an enemy, or has them follow a friend.
// Followers go where their leader goes and fight who they fight, so ordering a leader orders the group.
// SELECT twice on a follower picks its leader.
Games['start-crap'].start = (crowd, keep, pay = then => then()) => {
  const W = 256, H = 224, PANEL = 34, VIEW = H - PANEL, EDGE = 44, { map, kinds } = StartCrap, { frames, stamp } = map;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const GREEN = '#48e060', RED = '#ff5040', GOLD = '#ffcf5a';
  // How each kind looks and sounds. middle, top: how high up those are. ring: around its feet. wide: how much wider it is than most, to point at. legs: pictures a second when running, and how many there are
  // stand(t), attack(t, end), leap(t): which picture, that long into it. says: the tones for following, fighting, and going somewhere, as [from, to, how long, how loud]. What they say when they're picked is in voices.js
  const looks = {
    quarterback: { middle: 11, top: 34, ring: 9, legs: [13, 8], stand: t => 'stand' + Math.floor(t * 1.4) % 2,
      attack: t => (t < 0.2 ? 'throw0' : t < 0.42 ? 'throw1' : t < 0.54 ? 'throw2' : t < 0.85 ? 'throw3' : 'stand0'),
      says: { follow: [[200, 300, 0.16, 0.05]], fight: [[220, 330, 0.14, 0.05]], go: [[170, 200, 0.07, 0.04]] } },
    compy: { middle: 5, top: 17, ring: 7, legs: [15, 6], stand: t => 'stand' + (t % 5 < 2.4 ? 0 : t % 5 < 3.6 ? 1 : t % 5 < 4.1 ? 0 : 2), attack: t => 'scratch' + (t < 0.1 ? 0 : t < 0.26 ? 1 : 2),
      says: { follow: [[1000, 1500, 0.16, 0.05]], fight: [[1300, 700, 0.14, 0.05]], go: [[1000, 1200, 0.07, 0.04]] } },
    velociraptor: { middle: 11, top: 32, ring: 12, legs: [17, 8], stand: t => 'stand' + (t % 6 < 2.6 ? 0 : t % 6 < 3.6 ? 1 : t % 6 < 4.4 ? 0 : 2), attack: t => (t < 0.13 ? 'bite0' : t < 0.3 ? 'bite1' : t < 0.48 ? 'bite2' : 'stand0'),
      leap: t => 'leap' + (t < 0.25 ? 0 : t < 0.3 ? 1 : t < 0.39 ? 2 : t < 0.5 ? 3 : t < 0.6 ? 4 : 5),
      says: { follow: [[600, 980, 0.2, 0.05]], fight: [[1400, 480, 0.3, 0.06]], go: [[640, 820, 0.09, 0.04]] } },
    firefighter: { middle: 12, top: 35, ring: 10, legs: [12, 8], stand: t => 'stand' + Math.floor(t * 1.2) % 2, attack: t => (t < 0.25 ? 'hose0' : t < 1.75 ? 'hose' + (1 + Math.floor(t * 14) % 2) : t < 2 ? 'hose0' : 'stand0'),
      says: { follow: [[440, 660, 0.18, 0.05]], fight: [[600, 1100, 0.2, 0.05], [1100, 600, 0.32, 0.04]], go: [[480, 560, 0.09, 0.04]] } },      // a little siren
    forklift: { middle: 13, top: 40, ring: 13, legs: [12, 4], stand: t => 'stand' + (t % 7 < 4 ? Math.floor(t * 3) % 2 : t % 7 < 5.2 ? 2 : t % 7 < 6.4 ? 3 : 0), attack: t => (t < 0.2 ? 'fork0' : t < 0.36 ? 'fork1' : t < 0.66 ? 'fork2' : t < 0.9 ? 'fork3' : 'stand0'),
      says: { follow: [[90, 130, 0.25, 0.06]], fight: [[330, 330, 0.16, 0.05], [415, 415, 0.16, 0.04]], go: [[80, 115, 0.18, 0.06]] } },      // it beeps, rumbles, and honks
    brachiosaurus: { middle: 19, top: 66, ring: 21, wide: 10, legs: [7, 6], stand: t => 'stand' + (t % 8 < 3.6 ? 0 : t % 8 < 5 ? 1 : t % 8 < 6 ? 0 : 2),
      attack: (t, end) => (end === 'tail' ? (t < 0.38 ? 'tail0' : t < 0.52 ? 'tail1' : t < 1 ? 'tail2' : t < 1.4 ? 'tail3' : 'stand0') : t < 0.18 ? 'stand0' : t < 0.68 ? 'head0' : t < 1.35 ? 'head1' : t < 1.9 ? 'head2' : 'stand0'),
      says: { follow: [[90, 150, 0.5, 0.08]], fight: [[150, 55, 0.6, 0.1]], go: [[75, 95, 0.3, 0.08]] } },
    mule: { middle: 17, top: 37, ring: 15, wide: 4, legs: [8, 8], stand: t => (t < 2 ? 'balance' + Math.floor(t * 10) % 6 : 'stand0'),      // it steps in place until it has its balance, and then it's still, so the screen can be too
      attack: t => (t < 0.3 ? 'laser0' : t < 0.7 ? 'laser1' : t < 1 ? 'laser2' : 'stand0'),
      says: { follow: [[180, 300, 0.2, 0.05]], fight: [[130, 1300, 0.3, 0.05]], go: [[150, 150, 0.06, 0.05], [200, 200, 0.12, 0.04]] } },
    drone: { middle: 21, top: 44, ring: 12, legs: [16, 2], stand: t => 'stand' + (Math.floor(t * 16) % 2 + (Math.sin(t * 2.2) > 0 ? 2 : 0)),
      attack: t => (t < 1.4 ? 'drop' : 'stand') + (Math.floor(t * 16) % 2 + (t < 0.35 ? 0 : t < 0.95 ? 2 : t < 1.4 ? 4 : 0)),      // it drops one, bobs up, and folds the next box
      says: { follow: [[300, 620, 0.2, 0.04]], fight: [[880, 440, 0.16, 0.05]], go: [[340, 420, 0.12, 0.04]] } },
    dilophosaurus: { middle: 10, top: 36, ring: 12, legs: [13, 8], stand: t => 'stand' + (t % 6 < 2.8 ? 0 : t % 6 < 4 ? 1 : t % 6 < 4.6 ? 0 : 2), attack: t => (t < 0.16 ? 'spit0' : t < 0.42 ? 'spit1' : t < 0.68 ? 'spit2' : t < 0.88 ? 'spit3' : 'stand0'),
      says: { follow: [[400, 640, 0.18, 0.05]], fight: [[620, 260, 0.2, 0.05]], go: [[430, 520, 0.09, 0.04]] } },
  };
  const SIDES = { human: '#5aa0ff', dinosaur: '#ff9a4a', robot: '#c88aff' };
  const ARC = { football: 26, venom: 14, package: 0 }, SPLAT = {        // how high each flies, and where it lands: a burst of colors, and how wide
    football: { colors: ['#8a7a5a', '#d8c8a0'], many: 7, wide: 50, sound() { Sound.tone(130, 60, 0.14, 0.09); } },
    venom: { colors: ['#a8e83c', '#d8ff80', '#5c9c28'], many: 10, wide: 34, sound() { Sound.tone(700, 160, 0.1, 0.05); Sound.hiss(0.18, 0.03); } },
    package: { colors: ['#b98a52', '#f4f1e4', '#8a6238', '#f4f1e4'], many: 13, wide: 58, sound() { Sound.tone(95, 38, 0.22, 0.13); Sound.hiss(0.1, 0.05); } },      // cardboard, and those white things that get everywhere
  };
  const say = (u, what) => { for (const tone of looks[u.kind].says[what]) Sound.tone(...tone); };
  let war = StartCrap.war(), page = 'title', time = 0, since = 0, chosen = null, arrow = { x: W / 2, y: VIEW / 2 }, fast = 0, camera = { x: 256, y: 200 }, marks = [], bits = [], beams = [], chart = null, shake = 0, last = null;      // last: who was picked, when, and where, to notice a second press
  let hush = () => {}, spoke = false; StartCrap.voices.warm();      // hush: stops whoever's talking. spoke: the last thing said was that something else
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), turn = to => { page = to; since = 0; };
  const look = (x, y) => { camera.x = clamp(x - W / 2, 0, map.W - W); camera.y = clamp(y - VIEW / 2, 0, map.H - VIEW); };
  const begin = () => pay(newPlay);
  function newPlay() { war = StartCrap.war(); chosen = null; last = null; marks = []; bits = []; beams = []; arrow = { x: W / 2, y: VIEW / 2 }; look(392, 280); Sound.tone(200, 600, 0.2); turn('play'); }

  // Whoever is at that spot on the screen, or close enough
  function at(x, y) {
    let best = null, least = 15;
    for (const u of war.units) if (war.up(u)) { const d = Math.hypot(u.x - camera.x - x, u.y - looks[u.kind].middle - camera.y - y) - (looks[u.kind].wide || 0); if (d < least) { least = d; best = u; } }
    return best;
  }
  // One voice at a time. Pick someone who's already picked, and they might have something else to say. After that it starts over
  function select(u) {
    const { next, again } = StartCrap.voices, extra = u === chosen && !spoke && again(u.kind), clip = extra || next(u.kind);
    spoke = !!extra; chosen = u; hush(); hush = clip ? Sound.play(clip.samples, clip.rate, 0.45) : () => {};
  }
  // Pressed again, quickly and in the same place? It counts for the same one, even if they've moved, or someone's in front of them
  const again = (x, y) => last && time - last.time < 0.4 && Math.hypot(x - last.x, y - last.y) < 10 && war.up(last.who) ? last.who : null;
  function choose(x, y) {
    const twice = again(x, y), u = twice || at(x, y); if (!u) return;
    const lead = twice && u.follow; last = twice ? null : { who: u, time, x, y };
    select(lead || u);
    if (lead) { marks.push({ who: lead, t: 0, color: GREEN }); const px = lead.x - camera.x, py = lead.y - camera.y; if (px < 8 || px > W - 8 || py < 20 || py > VIEW - 4) look(lead.x, lead.y); }
  }
  function send(x, y) {
    if (!chosen || !war.up(chosen)) return;
    const who = at(x, y);
    if (who && who !== chosen && war.friends(who, chosen)) { war.follow(chosen, who); marks.push({ who, t: 0, color: GREEN }); say(chosen, 'follow'); }
    else if (who && who !== chosen) { war.attack(chosen, who); marks.push({ who, t: 0, color: RED }); say(chosen, 'fight'); }
    else { const px = x + camera.x, py = y + camera.y; war.go(chosen, px, py); marks.push({ x: px, y: py, t: 0, color: GREEN }); say(chosen, 'go'); }
  }

  function steer(dt, pad) {
    if (!pad.x && !pad.y) { fast = 0; return; }
    fast = Math.min(1, fast + dt * 2.2);
    const go = (70 + 170 * fast) * dt / (pad.x && pad.y ? 1.35 : 1); let x = arrow.x + pad.x * go, y = arrow.y + pad.y * go;
    // Near the edge, the map moves instead
    const push = (n, way, size, cam, whole) => { const over = way > 0 ? n - (size - EDGE) : way < 0 ? n - EDGE : 0; if (over * way <= 0) return [n, cam]; const to = clamp(cam + over, 0, whole - size); return [n - (to - cam), to]; };
    [x, camera.x] = push(x, pad.x, W, camera.x, map.W); [y, camera.y] = push(y, pad.y, VIEW, camera.y, map.H);
    arrow.x = clamp(x, 2, W - 3); arrow.y = clamp(y, 2, VIEW - 3);
  }
  function hear(news) {
    for (const it of news) {
      const { what, unit, by } = it;
      const { x, y } = unit;
      const thrown = kinds[(by || unit).kind].throws;
      if (what === 'slam') {
        const { x, y } = it; shake = 0.25; Sound.tone(70, 28, 0.35, 0.16); Sound.hiss(0.12, 0.05);
        for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; bits.push({ x: x + Math.cos(a) * 8, y: y + Math.sin(a) * 5, dx: Math.cos(a) * 75, dy: Math.sin(a) * 45 - 12, t: 0, c: ['#8a8478', '#b8b0a0', '#5a564e'][i % 3] }); }
      }
      if (what === 'spray') Sound.hiss(0.26, 0.045);
      if (what === 'laser') {
        const a = by.angle, to = [x, y - looks[unit.kind].middle]; beams.push({ from: [by.x + Math.cos(a) * 6, by.y + Math.sin(a) * 3.6 - 25], to, t: 0 });
        Sound.tone(2200, 240, 0.26, 0.06); Sound.tone(1100, 90, 0.2, 0.05);
        for (let i = 0; i < 9; i++) bits.push({ x: to[0], y: to[1], dx: Math.cos(i * 0.7) * 38, dy: Math.sin(i * 0.7) * 26 - 16, t: 0, c: ['#ff3a58', '#ffd0d8', '#ff8a5a'][i % 3] });
      }
      if (what === 'leap') Sound.tone(700, 1500, 0.22, 0.05);
      if (what === 'throw') { if (thrown === 'venom') Sound.hiss(0.14, 0.05); else if (thrown === 'package') Sound.tone(900, 240, 0.28, 0.03); else Sound.tone(300, 520, 0.12, 0.03); }
      if (what === 'hit') { const { colors, many, wide, sound } = SPLAT[thrown]; sound(); for (let i = 0; i < many; i++) { const a = i / many * Math.PI * 2; bits.push({ x, y: y - 9, dx: Math.cos(a) * wide, dy: Math.sin(a) * wide * 0.6 - 20, t: 0, c: colors[i % colors.length] }); } }
      if (what === 'scratch' && by.kind === 'forklift') { Sound.tone(210, 90, 0.12, 0.08); Sound.tone(1500, 1100, 0.06, 0.03); for (let i = 0; i < 8; i++) bits.push({ x, y: y - 8, dx: Math.cos(i * 0.8) * 42, dy: Math.sin(i * 0.8) * 18 - 42, t: 0, c: ['#ffe890', '#ffffff', '#a89878'][i % 3] }); }
      else if (what === 'scratch' && by.kind === 'velociraptor') { Sound.tone(it.claws ? 520 : 760, 150, it.claws ? 0.16 : 0.07, 0.06); for (let i = it.claws ? -1 : 0; i < (it.claws ? 2 : 1); i++) bits.push({ x: x + i * 6, y: y - 12 + i * 3, claw: true, t: 0 }); }
      else if (what === 'scratch') { Sound.tone(900, 400, 0.05, 0.04); bits.push({ x: x + (Math.random() - 0.5) * 8, y: y - 10 + (Math.random() - 0.5) * 6, claw: true, t: 0 }); }
      if (what === 'out') { crowd.victory(0.35); Sound.tone(420, 90, 0.4, 0.06); if (unit === chosen) chosen = unit.heir || null; }
    }
  }

  // ---- drawing ----
  const oval = (g, c, x, y, rx, ry) => { g.fillStyle = c; for (let i = 0, n = Math.ceil(rx * 5); i < n; i++) { const a = i / n * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1); } };
  function picture(u) {
    const way = ((Math.round(u.angle / (Math.PI * 2) * 16) % 16) + 16) % 16, { t } = u, { legs, stand, attack, leap } = looks[u.kind], name = what => u.kind + '-' + what + '-' + way;
    if (u.act === 'run') return name('run' + Math.floor(t * legs[0]) % legs[1]);
    if (u.act === 'back') return name(kinds[u.kind].flies ? stand(t) : 'run' + (legs[1] - 1 - Math.floor(t * legs[0] * 0.45) % legs[1]));      // the same steps, slower and in reverse
    if (u.act === 'fall') return name('fall' + (t < 0.14 ? 0 : 1));
    if (u.act === 'leap') return name(leap(t));
    return name(u.act === 'attack' ? attack(t, u.end) : stand(t));
  }
  const lying = u => u.act === 'fall' ? clamp(4.5 - u.t, 0, 1) : 1;         // they lie there a bit, and then they've gone home
  function people(g) {
    const list = war.units.filter(lying);
    return [...list.map(u => ({ y: kinds[u.kind].flies && (war.up(u) || map.wall(u.x, u.y)) ? 1e6 + u.y : u.y, draw(g) { const all = g.globalAlpha; g.globalAlpha = all * lying(u); stamp(g, picture(u), u.x + (u.flash ? 1 : 0), u.y); g.globalAlpha = all; if (u.act === 'fall') for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.1; if (lying(u) === 1) r(g, GOLD, u.x + Math.cos(a) * 8, u.y - 12 + Math.sin(a) * 3, 2, 2); } } })),
      ...war.balls.map(b => { const thrown = kinds[b.from.kind].throws, k = Math.min(1, b.t / b.lasts), x = b.x + (b.to.x - b.x) * k, y = b.y + (b.to.y - b.y) * k, z = b.z + ((thrown === 'package' ? 6 : 9) - b.z) * k + Math.sin(k * Math.PI) * b.lasts * (ARC[thrown]), way = (Math.round(Math.atan2((b.to.y - b.y) / 0.6, b.to.x - b.x) / (Math.PI * 2) * 16) + 16) % 16; return { y: y + 2, draw(g) { r(g, 'rgba(0,0,0,.4)', x - 2 + z * 0.4, y + z * 0.1, 4, 2); stamp(g, thrown + '-' + Math.floor(time * 24) % 4 + '-' + way, x, y - z * 0.8); } }; })];
  }
  function world(g) {
    const cx = Math.round(camera.x), cy = Math.min(map.H - VIEW, Math.round(camera.y) + (shake > 0 && !calm.matches ? Math.floor(time * 30) % 2 * 2 : 0)), list = people(g);
    map.draw(g, cx, cy, W, page === 'title' ? H : VIEW, list, g => {
      for (const m of marks) { const x = m.who ? m.who.x : m.x, y = m.who ? m.who.y : m.y, k = m.who ? 11 + Math.sin(m.t * 25) * 2 : 9 * (1 - m.t / 0.6) + 2; oval(g, m.color, x, y, k, k * 0.5); }
      if (chosen) for (const u of war.group(chosen)) if (u !== chosen) { const k = looks[u.kind].ring - 2; oval(g, '#2a8a3c', u.x, u.y, k, k * 0.5); }
      if (chosen) { const k = looks[chosen.kind].ring; oval(g, '#0c3014', chosen.x, chosen.y + 1, k, k * 0.55); oval(g, GREEN, chosen.x, chosen.y, k, k * 0.55); }
      for (const u of war.units) if (lying(u) === 1) stamp(g, '~' + picture(u), u.x, u.y);
    });
    g.save(); g.translate(-cx, -cy);
    g.globalAlpha = 0.28; for (const it of list) it.draw(g); g.globalAlpha = 1;           // a hint of whoever is behind something
    for (const u of war.units) if (kinds[u.kind].spray && u.act === 'attack') water(g, u);
    for (const { from, to, t } of beams) {
      const d = Math.ceil(Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]))) || 1, wide = t < 0.09 ? 3 : t < 0.15 ? 2 : 1;
      for (const [w, c] of [[wide + 2, 'rgba(255,58,88,.35)'], [wide, '#ff3a58'], [t < 0.09 ? 1 : 0, '#ffffff']]) if (w) for (let i = 0; i <= d; i++) r(g, c, Math.round(from[0] + (to[0] - from[0]) * i / d) - (w >> 1), Math.round(from[1] + (to[1] - from[1]) * i / d) - (w >> 1), w, w);
    }
    for (const b of bits) { if (b.claw) for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) r(g, b.t < 0.08 ? '#ffffff' : '#ffb0a0', b.x - 4 + i * 3 + j, b.y - 3 + j, 1, 1); else r(g, b.c, b.x + b.dx * b.t, b.y + b.dy * b.t + 110 * b.t * b.t, b.t < 0.2 ? 2 : 1, b.t < 0.2 ? 2 : 1); }
    for (const u of war.units) if (war.up(u) && (u === chosen || u.hp < kinds[u.kind].hp)) life(g, u, u.x - 9, u.y - looks[u.kind].top, 18, 3);
    for (const u of war.units) if (war.up(u) && war.units.some(o => o.follow === u)) count(g, u);
    g.restore();
  }
  // Drops fly out in rows, a bit up and then down. Each has its own spot in the fan
  function water(g, u) {
    const { wind, reach, spray: { wide, last } } = kinds[u.kind], x0 = u.x + Math.cos(u.angle) * 15, y0 = u.y + Math.sin(u.angle) * 9 - 14;
    for (let i = 0; i < 130; i++) {
      const born = wind + (i * 0.618 % 1) * 0.3 + Math.floor((u.t - wind - (i * 0.618 % 1) * 0.3) / 0.3) * 0.3, k = (u.t - born) / 0.3; if (born < wind || born > last || k < 0) continue;
      const a = u.angle + (((i * 0.7549 + born * 1.7) % 1) * 2 - 1) * wide, d = reach + 4 - 15, x = x0 + Math.cos(a) * d * k, y = y0 + Math.sin(a) * d * k * 0.6 + 12 * k * k - Math.sin(k * Math.PI) * 5, big = k > 0.55 ? 2 : 1;
      r(g, i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? '#bfe6ff' : '#6ab8f0', Math.round(x), Math.round(y), big + (i % 3 === 0 ? 1 : 0), big);
      if (k > 0.86 && i % 3 === 0) r(g, '#e8f8ff', Math.round(x) - 1, Math.round(y) - 2, 1, 1);
    }
  }
  function count(g, u) {                           // how many they lead, and themselves
    const n = '' + war.group(u).length, x = Math.round(u.x), y = Math.round(u.y) - looks[u.kind].top - 12;
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) Font.draw(g, n, x + i, y + j, '#0c1008', 2, 0.5);
    Font.draw(g, n, x, y, '#ffffff', 2, 0.5);
  }
  function life(g, u, x, y, w, h) { const k = u.hp / kinds[u.kind].hp; r(g, '#000000', x, y, w, h); r(g, '#3a2020', x + 1, y + 1, w - 2, h - 2); r(g, k > 0.6 ? GREEN : k > 0.3 ? GOLD : RED, x + 1, y + 1, Math.max(1, Math.round((w - 2) * k)), h - 2); }
  function panel(g) {
    r(g, '#0c0e10', 0, VIEW, W, PANEL); r(g, '#6a6e60', 0, VIEW, W, 1); r(g, '#33382f', 0, VIEW + 1, W, 2);
    const x = W - 48, y = VIEW + 3, kx = 48 / map.W, ky = 31 / map.H; if (!chart) chart = map.small(48, 31);
    g.drawImage(chart, x, y); r(g, '#33382f', x - 2, y, 2, 31);
    for (const u of war.units) if (war.up(u)) r(g, u === chosen ? '#ffffff' : SIDES[kinds[u.kind].side], x + u.x * kx - 1, y + u.y * ky - 1, 2, 2);
    const a = x + Math.round(camera.x * kx), b = y + Math.round(camera.y * ky), w = Math.round(W * kx), h = Math.round(VIEW * ky); r(g, '#f4f1e4', a, b, w, 1); r(g, '#f4f1e4', a, b + h - 1, w, 1); r(g, '#f4f1e4', a, b, 1, h); r(g, '#f4f1e4', a + w - 1, b, 1, h);
    if (page === 'over') return;
    if (!chosen) { Font.draw(g, Input.touch ? 'TAP SOMEONE' : 'POINT AT SOMEONE,', 8, VIEW + 10, '#c8ccb8'); Font.draw(g, Input.touch ? 'TO PICK THEM.' : 'AND PRESS SELECT.', 8, VIEW + 19, '#c8ccb8'); return; }
    const k = kinds[chosen.kind], f = frames['face-' + chosen.kind];
    g.save(); g.beginPath(); g.rect(1, VIEW + 3, 31, 31); g.clip(); stamp(g, 'face-' + chosen.kind, 1 + f[5], VIEW + 3 + f[6]); g.restore(); r(g, '#33382f', 33, y, 2, 31);
    Font.draw(g, k.name, 40, VIEW + 7, '#ffffff'); Font.draw(g, chosen.hp + '/' + k.hp, 40, VIEW + 15, GREEN); life(g, chosen, 70, VIEW + 16, 40, 4);
    Font.draw(g, chosen.target ? 'FIGHTING' : chosen.follow ? 'FOLLOWING' : chosen.path.length ? 'ON THE WAY' : 'WAITING FOR ORDERS', 40, VIEW + 24, '#8a9080');
  }
  function pointer(g) {
    const { x, y } = arrow, who = at(x, y);
    if (who && who !== chosen) {
      const c = chosen && !war.friends(who, chosen) ? RED : GREEN, u = Math.round(who.x - camera.x), v = Math.round(who.y - camera.y - looks[who.kind].middle), s = 11 + (looks[who.kind].wide || 0) + Math.round(Math.sin(time * 9));
      for (const i of [-1, 1]) for (const j of [-1, 1]) { r(g, c, i < 0 ? u - s : u + s - 4, v + j * s, 5, 1); r(g, c, u + i * s, j < 0 ? v - s : v + s - 4, 1, 5); }
    }
    const X = Math.round(x), Y = Math.round(y);
    for (let j = 0; j < 10; j++) { r(g, '#000000', X - 1, Y + j - 1, Math.min(j, 7) + 3, 3); } for (let j = 0; j < 9; j++) r(g, j < 7 ? '#e8f4d0' : '#9ab07a', X, Y + j, j < 7 ? j + 1 : 9 - j, 1);
  }
  const shout = (g, text, y, color, size) => { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2], [0, 2]]) Font.draw(g, text, W / 2 + i * Math.min(size, 2), y + j * Math.min(size, 2), '#0c1008', size, 0.5); Font.draw(g, text, W / 2, y, color, size, 0.5); };

  return {
    update(dt, pad) {
      time += dt; since += dt; shake -= dt;
      if (page === 'title') { look(384 + Math.sin(time * 0.13) * 180, 350 + Math.sin(time * 0.19) * 110); war.update(dt); if (pad.hit.action && since > 0.3) begin(); return; }
      for (const m of marks) m.t += dt; marks = marks.filter(m => m.t < 0.6); for (const b of beams) b.t += dt; beams = beams.filter(b => b.t < 0.2); for (const b of bits) b.t += dt; bits = bits.filter(b => b.t < (b.claw ? 0.16 : 0.5));
      steer(dt, pad); hear(war.update(dt));
      if (page === 'over') { if (pad.hit.action && since > 1) turn('title'); return; }
      if (pad.hit.action) choose(arrow.x, arrow.y);
      if (pad.hit.fire) send(arrow.x, arrow.y);
      if (war.left().length < 2) { crowd.victory(0.6); turn('over'); }
    },
    point(x, y) {                                  // the mouse: the arrow jumps there. on the little map, so do you
      if (page !== 'play') return true;
      if (y >= VIEW) { if (x >= W - 48) look((x - W + 48) / 48 * map.W, (y - VIEW - 3) / 31 * map.H); return false; }
      arrow = { x, y }; return true;
    },
    tap(x, y) {                                    // a finger: first who, then where. twice picks their leader. tap them again later to let go
      if (page === 'title') { begin(); return; }
      if (page === 'over') { if (since > 1) turn('title'); return; }
      if (y >= VIEW) { if (x >= W - 48) look((x - W + 48) / 48 * map.W, (y - VIEW - 3) / 31 * map.H); return; }
      arrow = { x, y }; const u = at(x, y);
      if (!chosen || again(x, y)) choose(x, y); else if (u === chosen) chosen = null; else send(x, y);
    },
    draw(g) {
      world(g);
      if (page === 'title') { shout(g, 'START CRAP', 44, '#ffb040', 5); shout(g, 'EVERYONE WAS GETTING ALONG.', 82, '#f4f1e4', 1); if (time % 1 < 0.7) shout(g, Input.touch ? 'TAP TO START' : 'PRESS SELECT', 186, '#ffffff', 2); return; }
      panel(g);
      if (page === 'play') pointer(g);
      if (page === 'over' && since > 0.8) { const [side] = war.left(); shout(g, side ? side.toUpperCase() + 'S WIN' : 'NOBODY WINS', 60, '#ffb040', 3); if (time % 1 < 0.7) shout(g, Input.touch ? 'TAP TO GO ON' : 'PRESS SELECT', 150, '#ffffff', 1); }
    },
    playing: () => page !== 'title',
    state: () => ({ page, war, chosen, arrow, camera }),                      // for testing
  };
};
