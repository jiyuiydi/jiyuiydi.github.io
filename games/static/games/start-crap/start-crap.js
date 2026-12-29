'use strict';
// Start Crap: what you see and hear, and giving orders. A first try at the feel of it: two kinds, and one of them does what you say.
// The arrow is the joystick's. SELECT picks whoever is under it. GO sends them there, sets them on an enemy, or has them follow a friend.
// Followers go where their leader goes and fight who they fight, so ordering a leader orders the group.
// SELECT twice on a follower picks its leader.
Games['start-crap'].start = (crowd, keep, pay = then => then()) => {
  const W = 256, H = 224, PANEL = 34, VIEW = H - PANEL, EDGE = 44, { map, kinds } = StartCrap, { frames, stamp } = map;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const GREEN = '#48e060', RED = '#ff5040', GOLD = '#ffcf5a';
  let war = StartCrap.war(), page = 'title', time = 0, since = 0, chosen = null, arrow = { x: W / 2, y: VIEW / 2 }, fast = 0, camera = { x: 256, y: 200 }, marks = [], bits = [], chart = null, last = null;      // last: who was picked, when, and where, to notice a second press
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), turn = to => { page = to; since = 0; };
  const look = (x, y) => { camera.x = clamp(x - W / 2, 0, map.W - W); camera.y = clamp(y - VIEW / 2, 0, map.H - VIEW); };
  const begin = () => pay(newPlay);
  function newPlay() { war = StartCrap.war(); chosen = null; last = null; marks = []; bits = []; arrow = { x: W / 2, y: VIEW / 2 }; look(392, 280); Sound.tone(200, 600, 0.2); turn('play'); }

  // Whoever is at that spot on the screen, or close enough
  function at(x, y) {
    let best = null, least = 15;
    for (const u of war.units) if (war.up(u)) { const d = Math.hypot(u.x - camera.x - x, u.y - (u.kind === 'compy' ? 6 : 11) - camera.y - y); if (d < least) { least = d; best = u; } }
    return best;
  }
  function select(u) { chosen = u; if (u.kind === 'compy') { Sound.tone(1100, 1700, 0.07); Sound.tone(1500, 900, 0.12, 0.03); } else Sound.tone(190, 150, 0.12, 0.07); }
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
    if (who && who !== chosen && war.friends(who, chosen)) { war.follow(chosen, who); marks.push({ who, t: 0, color: GREEN }); Sound.tone(chosen.kind === 'compy' ? 1000 : 200, chosen.kind === 'compy' ? 1500 : 300, 0.16, 0.05); }
    else if (who && who !== chosen) { war.attack(chosen, who); marks.push({ who, t: 0, color: RED }); Sound.tone(chosen.kind === 'compy' ? 1300 : 220, chosen.kind === 'compy' ? 700 : 330, 0.14, 0.05); }
    else { const px = x + camera.x, py = y + camera.y; war.go(chosen, px, py); marks.push({ x: px, y: py, t: 0, color: GREEN }); Sound.tone(chosen.kind === 'compy' ? 1000 : 170, chosen.kind === 'compy' ? 1200 : 200, 0.07, 0.04); }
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
    for (const { what, unit } of news) {
      const { x, y } = unit;
      if (what === 'throw') Sound.tone(300, 520, 0.12, 0.03);
      if (what === 'hit') { Sound.tone(130, 60, 0.14, 0.09); for (let i = 0; i < 7; i++) bits.push({ x, y: y - 9, dx: Math.cos(i * 0.9) * 50, dy: Math.sin(i * 0.9) * 30 - 20, t: 0, c: i % 2 ? '#d8c8a0' : '#8a7a5a' }); }
      if (what === 'scratch') { Sound.tone(900, 400, 0.05, 0.04); bits.push({ x: x + (Math.random() - 0.5) * 8, y: y - 10 + (Math.random() - 0.5) * 6, claw: true, t: 0 }); }
      if (what === 'out') { crowd.victory(0.35); Sound.tone(420, 90, 0.4, 0.06); if (unit === chosen) chosen = unit.heir || null; }
    }
  }

  // ---- drawing ----
  const oval = (g, c, x, y, rx, ry) => { g.fillStyle = c; for (let i = 0, n = Math.ceil(rx * 5); i < n; i++) { const a = i / n * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), 1, 1); } };
  function picture(u) {
    const way = ((Math.round(u.angle / (Math.PI * 2) * 16) % 16) + 16) % 16, { t } = u, compy = u.kind === 'compy', name = (what, n) => u.kind + '-' + what + n + '-' + way;
    if (u.act === 'run') return name('run', Math.floor(t * (compy ? 15 : 13)) % (compy ? 6 : 8));
    if (u.act === 'fall') return name('fall', t < 0.14 ? 0 : 1);
    if (u.act === 'attack') return compy ? name('scratch', t < 0.1 ? 0 : t < 0.26 ? 1 : 2) : t < 0.2 ? name('throw', 0) : t < 0.42 ? name('throw', 1) : t < 0.54 ? name('throw', 2) : t < 0.85 ? name('throw', 3) : name('stand', 0);
    return compy ? name('stand', t % 5 < 2.4 ? 0 : t % 5 < 3.6 ? 1 : t % 5 < 4.1 ? 0 : 2) : name('stand', Math.floor(t * 1.4) % 2);
  }
  const lying = u => u.act === 'fall' ? clamp(4.5 - u.t, 0, 1) : 1;         // they lie there a bit, and then they've gone home
  function people(g) {
    const list = war.units.filter(lying);
    return [...list.map(u => ({ y: u.y, draw(g) { const all = g.globalAlpha; g.globalAlpha = all * lying(u); stamp(g, picture(u), u.x + (u.flash ? 1 : 0), u.y); g.globalAlpha = all; if (u.act === 'fall') for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.1; if (lying(u) === 1) r(g, GOLD, u.x + Math.cos(a) * 8, u.y - 12 + Math.sin(a) * 3, 2, 2); } } })),
      ...war.balls.map(b => { const k = Math.min(1, b.t / b.lasts), x = b.x + (b.to.x - b.x) * k, y = b.y + (b.to.y - b.y) * k, z = 24 + (9 - 24) * k + Math.sin(k * Math.PI) * b.lasts * 26, way = (Math.round(Math.atan2((b.to.y - b.y) / 0.6, b.to.x - b.x) / (Math.PI * 2) * 16) + 16) % 16; return { y: y + 2, draw(g) { r(g, 'rgba(0,0,0,.4)', x - 2 + z * 0.4, y + z * 0.1, 4, 2); stamp(g, 'football-' + Math.floor(time * 24) % 4 + '-' + way, x, y - z * 0.8); } }; })];
  }
  function world(g) {
    const cx = Math.round(camera.x), cy = Math.round(camera.y), list = people(g);
    map.draw(g, cx, cy, W, page === 'title' ? H : VIEW, list, g => {
      for (const m of marks) { const x = m.who ? m.who.x : m.x, y = m.who ? m.who.y : m.y, k = m.who ? 11 + Math.sin(m.t * 25) * 2 : 9 * (1 - m.t / 0.6) + 2; oval(g, m.color, x, y, k, k * 0.5); }
      if (chosen) for (const u of war.group(chosen)) if (u !== chosen) { const k = u.kind === 'compy' ? 8 : 7; oval(g, '#2a8a3c', u.x, u.y, k, k * 0.5); }
      if (chosen) { const k = chosen.kind === 'compy' ? 10 : 9; oval(g, '#0c3014', chosen.x, chosen.y + 1, k, k * 0.55); oval(g, GREEN, chosen.x, chosen.y, k, k * 0.55); }
      for (const u of war.units) if (lying(u) === 1) stamp(g, '~' + picture(u), u.x, u.y);
    });
    g.save(); g.translate(-cx, -cy);
    g.globalAlpha = 0.28; for (const it of list) it.draw(g); g.globalAlpha = 1;           // a hint of whoever is behind something
    for (const b of bits) { if (b.claw) for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) r(g, b.t < 0.08 ? '#ffffff' : '#ffb0a0', b.x - 4 + i * 3 + j, b.y - 3 + j, 1, 1); else r(g, b.c, b.x + b.dx * b.t, b.y + b.dy * b.t + 110 * b.t * b.t, b.t < 0.2 ? 2 : 1, b.t < 0.2 ? 2 : 1); }
    for (const u of war.units) if (war.up(u) && (u === chosen || u.hp < kinds[u.kind].hp)) life(g, u, u.x - 9, u.y - (u.kind === 'compy' ? 22 : 34), 18, 3);
    for (const u of war.units) if (war.up(u) && war.units.some(o => o.follow === u)) count(g, u);
    g.restore();
  }
  function count(g, u) {                           // how many they lead, and themselves
    const n = '' + war.group(u).length, x = Math.round(u.x), y = Math.round(u.y) - (u.kind === 'compy' ? 34 : 46);
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) Font.draw(g, n, x + i, y + j, '#0c1008', 2, 0.5);
    Font.draw(g, n, x, y, '#ffffff', 2, 0.5);
  }
  function life(g, u, x, y, w, h) { const k = u.hp / kinds[u.kind].hp; r(g, '#000000', x, y, w, h); r(g, '#3a2020', x + 1, y + 1, w - 2, h - 2); r(g, k > 0.6 ? GREEN : k > 0.3 ? GOLD : RED, x + 1, y + 1, Math.max(1, Math.round((w - 2) * k)), h - 2); }
  function panel(g) {
    r(g, '#0c0e10', 0, VIEW, W, PANEL); r(g, '#6a6e60', 0, VIEW, W, 1); r(g, '#33382f', 0, VIEW + 1, W, 2);
    const x = W - 48, y = VIEW + 3, kx = 48 / map.W, ky = 31 / map.H; if (!chart) chart = map.small(48, 31);
    g.drawImage(chart, x, y); r(g, '#33382f', x - 2, y, 2, 31);
    for (const u of war.units) if (war.up(u)) r(g, u === chosen ? '#ffffff' : u.kind === 'compy' ? '#ff9a4a' : '#5aa0ff', x + u.x * kx - 1, y + u.y * ky - 1, 2, 2);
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
      const c = chosen && !war.friends(who, chosen) ? RED : GREEN, u = Math.round(who.x - camera.x), v = Math.round(who.y - camera.y - (who.kind === 'compy' ? 6 : 11)), s = 11 + Math.round(Math.sin(time * 9));
      for (const i of [-1, 1]) for (const j of [-1, 1]) { r(g, c, i < 0 ? u - s : u + s - 4, v + j * s, 5, 1); r(g, c, u + i * s, j < 0 ? v - s : v + s - 4, 1, 5); }
    }
    const X = Math.round(x), Y = Math.round(y);
    for (let j = 0; j < 10; j++) { r(g, '#000000', X - 1, Y + j - 1, Math.min(j, 7) + 3, 3); } for (let j = 0; j < 9; j++) r(g, j < 7 ? '#e8f4d0' : '#9ab07a', X, Y + j, j < 7 ? j + 1 : 9 - j, 1);
  }
  const shout = (g, text, y, color, size) => { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2], [0, 2]]) Font.draw(g, text, W / 2 + i * Math.min(size, 2), y + j * Math.min(size, 2), '#0c1008', size, 0.5); Font.draw(g, text, W / 2, y, color, size, 0.5); };

  return {
    update(dt, pad) {
      time += dt; since += dt;
      if (page === 'title') { look(384 + Math.sin(time * 0.13) * 180, 350 + Math.sin(time * 0.19) * 110); war.update(dt); if (pad.hit.action && since > 0.3) begin(); return; }
      for (const m of marks) m.t += dt; marks = marks.filter(m => m.t < 0.6); for (const b of bits) b.t += dt; bits = bits.filter(b => b.t < (b.claw ? 0.16 : 0.5));
      steer(dt, pad); hear(war.update(dt));
      if (page === 'over') { if (pad.hit.action && since > 1) turn('title'); return; }
      if (pad.hit.action) choose(arrow.x, arrow.y);
      if (pad.hit.fire) send(arrow.x, arrow.y);
      if (!war.standing('compy') || !war.standing('quarterback')) { crowd.victory(0.6); turn('over'); }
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
      if (page === 'over' && since > 0.8) { const c = war.standing('compy'), q = war.standing('quarterback'); shout(g, c ? 'COMPIES WIN' : q ? 'HUMANS WIN' : 'NOBODY WINS', 60, '#ffb040', 3); if (time % 1 < 0.7) shout(g, Input.touch ? 'TAP TO GO ON' : 'PRESS SELECT', 150, '#ffffff', 1); }
    },
    playing: () => page !== 'title',
    state: () => ({ page, war, chosen, arrow, camera }),                      // for testing
  };
};
