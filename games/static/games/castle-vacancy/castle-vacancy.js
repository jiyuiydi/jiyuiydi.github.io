'use strict';
// Castle Vacancy: what you see and hear, page by page. The rules are in castle.js, and what everything looks like is in looks.js.
// Once PEARL has been to bed, the night isn't over: see ending.js.
Games['castle-vacancy'].start = (crowd, keep, pay = then => then(), reward = () => { }) => {
  const VW = 256, VH = 224, TOP = 20, { W, H, NIGHT, CHARM, AGAIN, level, stars, looks } = CastleVacancy, { r, INK, put, GUESTS } = looks, GOLD = '#ffd050', PAPER = '#f4ecd8', IDS = Object.keys(GUESTS);
  const shout = (g, text, x, y, size, color = GOLD) => { for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2]]) Font.draw(g, text, x + i * Math.ceil(size / 2), y + j * Math.ceil(size / 2), INK, size, 0.5); Font.draw(g, text, x, y, color, size, 0.5); };
  const pick = list => list[Math.floor(Math.random() * list.length)], clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const tune = (notes, each = 0.1, volume = 0.03, type = 'square') => notes.forEach((n, i) => Sound.tone(n, n, 0.12 + i * each, volume, type));
  const SAYS = {
    ouch: ['DRAUGHTY!', 'THE SERVICE IS ROUGH.', 'WATCH IT, BELLHOP!', 'IS THAT INCLUDED?'], hurt: ['OW!', 'EEK!', 'NOT THE FACE!'], scream: ['AAAH!', 'EEEK!', 'WHAT IS THAT?', 'NOPE!'], seen: ['A VAMPIRE!', 'THOSE TEETH!', 'YIKES!'],
    charm: ['WHAT NICE STAFF.', 'I FEEL SO CALM.', 'LOVELY PLACE.', 'BEDTIME, I THINK.'], garlic: 'WHAT A NECKLACE!', candle: 'SO ROMANTIC.', chicken: 'STILL WARM!',
  };
  let page = 'title', since = 0, time = 0, night = null, cam = { x: 0, y: 0 }, bits = [], bubbles = [], winds = [], shake = 0, freeze = 0, banner = null, tense = 0, sleepy = 0, posed = 0, last = null;      // last: the ending, if it came to that
  const queued = { action: false, fire: false };       // pressed while everything stood still for a moment
  const turn = to => { page = to; since = 0; };
  const bubble = (who, text) => { bubbles = bubbles.filter(b => b.who !== who); bubbles.push({ who, text, t: 1.7 }); };
  const burst = (x, y, n, colors, fast = 90) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = fast * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0.4 + Math.random() * 0.4, c: pick(colors), s: Math.random() < 0.4 ? 3 : 2 }); } };
  const WOOD = ['#8a5030', '#b87848', '#5c3020'], heard = x => clamp(1 - Math.max(0, Math.abs(x - night.me.x) - 140) / 400, 0.15, 1);      // farther away is quieter

  function tell(what, d) {
    const { me } = night || { me: {} };
    if (what === 'bat') { burst(me.x, me.y - 14, 5, ['#5a3078', '#8a50a8'], 50); Sound.tone(300, 620, 0.09, 0.025, 'triangle'); }
    if (what === 'land') { burst(me.x, me.y - 10, 4, ['#5a3078', '#8a50a8'], 40); Sound.tone(420, 200, 0.08, 0.02, 'triangle'); }
    if (what === 'strike') Sound.hiss(0.08, 0.025);
    if (what === 'gust') { for (let i = 0; i < 9; i++) winds.push({ x: me.x + me.face * (10 + Math.random() * 20), y: me.y - 4 - i * 5 + Math.random() * 6, d: me.face, t: 0.3 + Math.random() * 0.15 }); Sound.hiss(0.35, 0.05); }
    if (what === 'door') { Sound.tone(d.shut ? 110 : 200, d.shut ? 50 : 300, 0.15, 0.07); if (d.shut) { shake = 0.12; burst(d.x, level(d.f) - 4, 6, ['#a890b8', '#6a5880'], 50); } }
    if (what === 'creak') Sound.tone(180, 320, 0.35, 0.02 * heard(d.x), 'sawtooth');
    if (what === 'grab') Sound.tone(260, 390, 0.08, 0.035); if (what === 'put') Sound.tone(200, 120, 0.08, 0.035);
    if (what === 'hit') { freeze = 0.05; burst(d.x, level(d.f) - 20, 7, ['#ffffff', GOLD], 100); Sound.tone(190, 60, 0.12, 0.08, 'triangle'); }
    if (what === 'heap') { freeze = 0.08; burst(d.x, level(d.f) - 16, 16, d.kind === 'wolf' ? ['#6a5464', '#a89098'] : ['#d8cca0', '#a8986c'], 110); Sound.tone(260, 40, 0.45, 0.07); }
    if (what === 'rise') { burst(d.x, level(d.f) - 8, 8, ['#a89098', '#d8cca0'], 60); Sound.tone(60, 200, 0.5, 0.05 * heard(d.x), 'sawtooth'); }
    if (what === 'growl') Sound.tone(90, 130, 0.3, 0.06 * heard(d.x), 'sawtooth');
    if (what === 'swipe') Sound.hiss(0.1, 0.05 * heard(d.x));
    if (what === 'smash') { burst(d.x, d.y - 14, 5, WOOD, 80); Sound.tone(120, 60, 0.1, 0.06 * heard(d.x)); Sound.hiss(0.07, 0.05 * heard(d.x)); }
    if (what === 'broken') { burst(d.x, d.y - 14, 18, WOOD, 140); Sound.hiss(0.3, 0.08 * heard(d.x)); }
    if (what === 'crash') { shake = 0.3; freeze = 0.07; Sound.tone(100, 30, 0.35, 0.1); }
    if (what === 'found' || what === 'chicken') { burst(d.x, level(d.f === undefined ? Math.round((level(0) - d.y) / 88) : d.f) - 12, 8, [GOLD, '#ffffff'], 60); tune([660, 880], 0.08); }
    if (what === 'give') { bubble(d.g, SAYS[d.kind]); tune([523, 659, 784], 0.07); crowd.victory(0.35); }
    if (what === 'charm') { posed = 0.7; freeze = 0.12; banner = ['GOOD EVENING.', 1.4]; { const g = night.guests.find(g => g.charmed); bubble(g, pick(SAYS.charm)); } tune([330, 415, 494, 622], 0.14, 0.03, 'triangle'); }
    if (what === 'faded') { Sound.tone(620, 200, 0.5, 0.04, 'triangle'); } if (what === 'ready') tune([494, 622], 0.1, 0.03, 'triangle');
    if (what === 'seen') { bubble(d, pick(SAYS.seen)); Sound.tone(700, 1100, 0.2, 0.035); } if (what === 'scream') { bubble(d, pick(SAYS.scream)); Sound.tone(800, 1250, 0.22, 0.03 * heard(d.x)); }
    if (what === 'ouch') { bubble(d, pick(d.charmed ? SAYS.ouch : SAYS.hurt)); burst(d.x, night.y(d) - 16, 8, ['#ff5a70', '#ffffff'], 80); Sound.tone(420, 140, 0.25, 0.07); shake = Math.max(shake, 0.1); }
    if (what === 'burn') { burst(d.x, level(d.f) - 18, 26, ['#ffa030', '#ffe890', '#e85828'], 130); Sound.hiss(0.5, 0.08); crowd.victory(0.35); }
    if (what === 'garlic') { burst(d.x, level(d.f) - 24, 8, ['#90a860', '#f0ecf8'], 70); Sound.tone(500, 260, 0.3, 0.05, 'sawtooth'); }
    if (what === 'faint') { banner = [GUESTS[d.id].name + ' FAINTED!', 2]; Sound.groan(0.7); crowd.loss(0.6); }
    if (what === 'bed') { banner = [GUESTS[d.id].name + ' IS IN BED!', 2]; tune([523, 659, 784, 1047], 0.12, 0.04); crowd.victory(0.6); }
    if (what === 'over') { crowd.tension(0); tense = 0; const n = night.guests.filter(g => g.state === 'bed').length; if (n === 3) crowd.victory(1); else if (!n) crowd.loss(0.7); }
  }
  function begin() { last = null; night = CastleVacancy.night(tell); bits = []; bubbles = []; winds = []; banner = null; tense = 0; look(1); turn('play'); banner = ['THE BUS IS HERE!', 2.4]; tune([392, 392, 523], 0.15, 0.04); }
  function look(k) { const { me } = night, x = clamp(me.x + me.face * 26 - VW / 2, 0, W - VW), y = clamp(me.y - 118, 0, H - (VH - TOP)); cam.x += (x - cam.x) * k; cam.y += (y - cam.y) * Math.min(1, k * 1.5); }

  // ---- drawing the night ----
  function world(g) {
    const { me, doors, cracks, things, monsters, guests } = night, staff = night.charm > 0;
    const ox = Math.round(cam.x + Math.sin(shake * 95) * shake * 9), oy = Math.round(cam.y + Math.cos(shake * 80) * shake * 7);
    g.save(); g.beginPath(); g.rect(0, TOP, VW, VH - TOP); g.clip(); g.translate(-ox, TOP - oy);
    const seen = (x, far = 40) => x > ox - far && x < ox + VW + far;
    g.drawImage(looks.castle(), 0, 0);
    for (const [x, y] of looks.torches) if (seen(x)) { r(g, 'rgba(255,170,60,.07)', x - 22, y - 20, 45, 40); r(g, 'rgba(255,170,60,.08)', x - 13, y - 13, 27, 26); looks.flame(g, x, y, time); }
    for (const c of cracks) if (seen(c.x)) { const y = level(c.f) - 30; if (c.open) { r(g, INK, c.x - 9, y, 18, 15); r(g, '#0a0814', c.x - 7, y + 2, 14, 11); } else { for (const [i, j, w, h] of [[-7, 0, 5, 1], [-3, 1, 1, 5], [-2, 5, 6, 1], [3, 6, 1, 6], [-5, 11, 9, 1], [-6, 6, 1, 6], [4, 1, 1, 4]]) r(g, INK, c.x + i, y + j, w, h); r(g, '#8a78a0', c.x - 2, y + 6, 5, 1); r(g, '#a890b8', c.x - 6, y + 1, 3, 1); r(g, '#a890b8', c.x + 4, y + 7, 4, 1); if (time % 2.5 < 0.15) r(g, '#ffffff', c.x, y + 3, 2, 2); } }
    for (const d of doors) if (seen(d.x)) looks.door(g, d, time);
    for (const t of things) if (seen(t.x)) { put(g, looks.thing(t.kind, t.big ? Math.min(3, 5 - t.hp) : 0), t.x, t.y - (t.big || t.falling ? 0 : Math.round(Math.sin(time * 4 + t.x) + 1)) + 2); }
    for (const m of monsters) if (seen(m.x)) {
      const y = level(m.f);
      if (m.heap) { put(g, looks.heap(m.kind), m.x + (m.heap < 2 ? Math.sin(time * 50) : 0), y); continue; }
      const pose = m.doing === 'wind' || m.doing === 'smash' && m.smash < 0.35 ? 'wind' : m.doing === 'smash' || m.doing === 'rest' && m.rest > 1.4 ? 'swipe' : m.doing === 'walk' && time * (m.prey ? 7 : 3) % 1 < 0.5 ? 'walk' : 'stand';
      const limp = m.hp <= 1 ? Math.round(Math.abs(Math.sin(time * 5)) * 2) : 0;
      put(g, looks.monster(m.kind, pose, staff), m.x + (m.doing === 'stun' ? Math.sin(time * 60) : 0), y + limp * 0.5, m.dir);
      const all = CastleVacancy.KINDS[m.kind].hp; if (m.hp < all) for (let i = 0; i < all; i++) r(g, i < m.hp ? (m.hp === 1 ? '#ff5a4a' : GOLD) : '#201830', m.x - all * 2 + i * 4, y - 47, 3, 3);
      if (m.doing === 'wind') shout(g, '!', m.x, y - 58, 2, '#ff5a4a'); if (m.hp === 1 && time % 1 < 0.5) r(g, '#a0e0ff', m.x - m.dir * 8, y - 38, 2, 3);
    }
    for (const n of guests) if (n.state === 'here' && seen(n.x)) guest(g, n);
    for (const n of guests) if (n.state === 'bed') { const i = IDS.indexOf(n.id), x = CastleVacancy.BED + 11 + i * 23, y = level(2) - 13; g.save(); g.beginPath(); g.rect(x - 8, y - 14, 18, 14); g.clip(); put(g, looks.face(n.id), x, y); g.restore(); Font.draw(g, 'Z', x + 4 + Math.sin(time * 2 + i) * 2, y - 16 - time * 6 % 12, '#ffffff'); }
    count(g, me);
    for (const w of winds) r(g, 'rgba(220,240,255,.8)', w.x, w.y, 16, 1);
    for (const b of bits) r(g, b.c, b.x, b.y, b.s, b.s);
    const spoken = [];
    for (const b of bubbles) if (b.who.state !== 'bed') { const w = Font.width(b.text) + 7, x = clamp(b.who.x, ox + w / 2 + 2, ox + VW - w / 2 - 2), low = night.y(b.who) - (b.who.id === 'tuck' ? 60 : 54); if (!seen(b.who.x, -4)) continue; let y = low; while (spoken.some(s => Math.abs(s[0] - x) < (s[2] + w) / 2 + 2 && Math.abs(s[1] - y) < 13)) y -= 13; spoken.push([x, y, w]); r(g, INK, x - w / 2 - 1, y - 1, w + 2, 13); r(g, '#ffffff', x - w / 2, y, w, 11); r(g, '#ffffff', b.who.x - 1, y + 11, 3, low - y + 3); Font.draw(g, b.text, x + 0.5, y + 3, INK, 1, 0.5); }
    g.restore();
    edges(g, ox, oy);
  }
  function guest(g, n) {
    const y = night.y(n) + (n.stair ? 1 : 0), moving = !n.pause || n.pause < 0 || n.charmed && !n.stuck, quick = n.panic > 0, pose = n.sore > 2.1 ? 'ouch' : quick ? 'run' : moving && time * 4 % 1 < 0.5 ? 'walk' : 'stand';
    if (n.id === 'tuck') looks.balloon(g, n.x, y, n.dir, time);
    if (n.sore && time % 0.14 < 0.05) return;
    put(g, looks.guest(n.id, pose), n.x, y - (quick && time * 9 % 1 < 0.5 ? 2 : 0), n.dir);
    const head = y - { pearl: 36, hank: 38, tuck: 28 }[n.id];
    if (n.has === 'garlic') for (const [i, j] of [[-4, 0], [-2, 2], [1, 3], [4, 2], [6, 0]]) { r(g, INK, n.x + n.dir * i - 2, head + 15 + j, 4, 4); r(g, '#f0ecf8', n.x + n.dir * i - 1, head + 16 + j, 2, 2); }
    if (n.has === 'candle') { r(g, INK, n.x + n.dir * 9 - 2, y - 20, 4, 8); r(g, '#f4f0e0', n.x + n.dir * 9 - 1, y - 19, 2, 6); r(g, '#ffa030', n.x + n.dir * 9 - 1, y - 23 - time * 8 % 2, 2, 3); }
    if (n.charmed) for (let i = 0; i < 3; i++) { const a = time * 3 + i * 2.1; r(g, i % 2 ? '#ff8ab0' : '#c080ff', n.x + Math.cos(a) * 9, head - 5 + Math.sin(a) * 3, 2, 2); }
  }
  function count(g, me) {
    const own = me.carry;
    if (me.air) { if (own) put(g, looks.thing(own.kind, own.big ? Math.min(3, 5 - own.hp) : 0), me.x, me.y + (own.big ? 20 : 12)); put(g, looks.bat(time * 9 % 1 < 0.5), me.x, me.y - 6 + Math.sin(time * 8), me.face); return; }
    const walk = me.moving && time * 7 % 1 < 0.5, pose = posed > 0 ? 'charm' : me.strike > 0.1 && !(own && own.big) ? 'strike' : own ? (walk ? 'carrywalk' : 'carry') : walk ? 'walk' : 'stand';
    put(g, looks.count(pose), me.x, me.y, me.face);
    if (own && pose !== 'strike') put(g, looks.thing(own.kind, own.big ? Math.min(3, 5 - own.hp) : 0), me.x, me.y - 38, me.face); else if (own) put(g, looks.thing(own.kind), me.x + me.face * 24, me.y - 10);
  }
  // Whoever's out of sight looks in from the edge, and it flashes when something's after them
  function edges(g, ox, oy) {
    const used = [];
    for (const n of night.here()) {
      const x = n.x - ox, y = night.y(n) - 18 - oy + TOP; if (x > -4 && x < VW + 4 && y > TOP - 6 && y < VH + 4) continue;
      const px = clamp(x, 12, VW - 12); const free = p => p > TOP + 10 && p < VH - 10 && !used.some(u => Math.abs(u[0] - px) < 23 && Math.abs(u[1] - p) < 21), want = clamp(y, TOP + 12, VH - 12);
      const py = [0, -21, 21, -42, 42, -63, 63].map(by => want + by).find(free) || want; used.push([px, py]);      // next to each other, not on top
      const bad = night.danger(n), c = bad ? (time % 0.3 < 0.15 ? '#ff4a4a' : '#ffffff') : n.charmed ? '#c080ff' : '#6a5880'; r(g, INK, px - 11, py - 10, 22, 20); r(g, c, px - 10, py - 9, 20, 18); r(g, '#201830', px - 8, py - 7, 16, 14);
      g.save(); g.beginPath(); g.rect(px - 8, py - 7, 16, 14); g.clip(); put(g, looks.face(n.id), px, py + 7); g.restore();
      const [ax, ay] = x < 0 ? [px - 12, py] : x > VW ? [px + 12, py] : y < TOP + 12 ? [px, py - 12] : [px, py + 12]; r(g, c, ax - 2, ay - 2, 4, 4);
    }
  }
  const heart = (g, x, y, on) => { const c = on ? '#ff4a60' : '#3a3050'; r(g, c, x, y, 2, 3); r(g, c, x + 3, y, 2, 3); r(g, c, x + 1, y + 1, 3, 3); r(g, c, x + 2, y + 4, 1, 1); };
  function hud(g) {
    r(g, INK, 0, 0, VW, TOP); r(g, '#4a3c60', 0, TOP - 1, VW, 1);
    night.guests.forEach((n, i) => {
      const x = 3 + i * 37, bad = n.state === 'here' && night.danger(n) && time % 0.3 < 0.15; Font.draw(g, GUESTS[n.id].name, x, 3, bad ? '#ff4a4a' : GUESTS[n.id].color);
      if (n.state === 'here') { for (let k = 0; k < 3; k++) heart(g, x + k * 7, 11, k < n.hearts); if (n.has) { r(g, n.has === 'garlic' ? '#f0ecf8' : '#ffa030', x + 23, 11, 4, 4); r(g, n.has === 'garlic' ? '#90a860' : '#f4f0e0', x + 24, n.has === 'garlic' ? 9 : 14, 2, 2); } }
      else Font.draw(g, n.state === 'bed' ? 'IN BED' : 'FAINTED', x, 11, n.state === 'bed' ? '#5ff0a0' : '#8a80a8');
    });
    const ready = !night.charm && !night.again, k = night.charm ? night.charm / CHARM : ready ? 1 : 1 - night.again / AGAIN; Font.draw(g, ready ? 'CHARM READY' : 'CHARM', 114, 3, ready && time % 0.6 < 0.4 ? '#ffffff' : '#c080ff'); r(g, '#3a3050', 114, 11, 46, 5); r(g, night.charm ? '#ff8ab0' : ready ? '#c080ff' : '#7050a0', 114, 11, 46 * k, 5);
    // The whole castle, very small
    const mx = 168, w = 58, s = w / W; for (let f = 0; f < 3; f++) r(g, '#4a3c60', mx, 17 - f * 5, w, 1);
    for (const m of night.monsters) if (!m.heap) r(g, '#e05050', mx + m.x * s, 15 - m.f * 5, 2, 2); for (const n of night.here()) r(g, GUESTS[n.id].color, mx + n.x * s, 15 - (level(0) - night.y(n)) / 88 * 5, 2, 2); r(g, '#ffffff', mx + night.me.x * s, 15 - (level(0) - night.me.y) / 88 * 5, 2, 2);
    const late = night.time < 40, clock = 9 + Math.floor((1 - night.time / NIGHT) * 9), hour = (clock - 1) % 12 + 1; Font.draw(g, hour + (clock < 12 ? 'PM' : 'AM'), VW - 3, 3, late && time % 0.5 < 0.25 ? '#ff8a5a' : PAPER, 1, 1); Font.draw(g, 'DAWN 6', VW - 3, 11, '#8a80a8', 1, 1);
  }

  // ---- the other pages ----
  function sky(g) {
    ['#0c0a24', '#141034', '#201848', '#34205c', '#542c6c', '#80406c'].forEach((c, i) => r(g, c, 0, i * 38, VW, 38)); for (let i = 0; i < 50; i++) r(g, i % 4 ? '#8a90c8' : '#ffffff', i * 73 % VW, i * 41 % 130, 1, 1);
    for (let j = -24; j <= 24; j++) { const k = Math.round(Math.sqrt(576 - j * j)); r(g, '#f4f0d0', 196 - k, 84 + j, k * 2, 1); } r(g, '#d8d0a8', 186, 76, 8, 6); r(g, '#d8d0a8', 202, 92, 6, 5); r(g, '#d8d0a8', 198, 68, 4, 3);
    const c = '#120c20'; for (const [x, y, w] of [[20, 92, 26], [44, 116, 60], [78, 82, 22], [98, 106, 44], [136, 96, 20], [150, 126, 40]]) { r(g, c, x, y, w, 100); for (let i = 0; i < w; i += 6) r(g, c, x + i, y - 4, 4, 4); }
    for (const [x, y, w] of [[33, 92, 15], [89, 82, 13], [146, 96, 12]]) for (let j = 0; j < 24; j++) r(g, c, x - w * j / 24, y - 28 + j, w * 2 * j / 24, 1);
    for (const [x, y] of [[30, 104], [86, 96], [58, 130], [74, 130], [112, 122], [143, 110], [164, 140]]) r(g, time % 5 < 4.8 ? '#ffc850' : '#805020', x, y, 4, 7);
    for (let x = 0; x < VW; x++) r(g, '#0a0814', x, 166 + Math.sin(x / 30) * 6, 1, 70);
  }
  function title(g) {
    sky(g); shout(g, 'CASTLE', VW / 2, 14, 6, '#e84058'); shout(g, 'VACANCY', VW / 2, 50, 4, GOLD);
    put(g, looks.count(since % 6 > 4 ? 'charm' : 'stand'), 60, 204, 1); IDS.forEach((id, i) => { if (id === 'tuck') looks.balloon(g, 138 + i * 28, 204, -1, time); put(g, looks.guest(id, 'stand'), 138 + i * 28, 204, -1); }); if (since % 6 > 4) { r(g, '#ffffff', 26, 146, 66, 11); Font.draw(g, 'GOOD EVENING.', 59, 149, INK, 1, 0.5); r(g, '#ffffff', 60, 157, 2, 3); }
    if (time % 1 < 0.7) shout(g, 'PRESS THE BUTTON', VW / 2, 213, 1, '#ffffff');
  }
  function how(g) {
    r(g, '#1a1230', 0, 0, VW, VH); r(g, '#e84058', 0, 0, VW, 2); shout(g, 'TONIGHT, YOU HAVE GUESTS', VW / 2, 9, 2, GOLD);
    Font.wrap('GET THEM TO THEIR BEDROOMS, TOP FLOOR, ON THE RIGHT, BEFORE DAWN. TRY NOT TO LET THEM NOTICE THE MONSTERS.', 236).forEach((l, i) => Font.draw(g, l, VW / 2, 27 + i * 9, PAPER, 1, 0.5));
    const button = n => (Input.touch ? { action: 'STRIKE', fire: 'WIND' }[n] : Input.name(n)), rows = [
      [Input.name('up'), 'FLY. YOU TURN BACK WHEN YOU REACH A FLOOR'], [Input.name('down'), 'PICK UP, OR PUT DOWN. HOLD IT TO SINK THROUGH'], [button('action'), 'STRIKE A MONSTER, OR DROP FURNITURE ON IT'], [button('fire'), 'WIND: PUSHES EVERYONE, AND SLAMS DOORS']];
    rows.forEach(([k, text], i) => { const y = 60 + i * 15; r(g, '#3a2c58', 6, y - 3, 40, 12); Font.draw(g, Font.width(k) > 38 ? k.slice(0, 7) : k, 26, y, GOLD, 1, 0.5); Font.draw(g, text, 51, y, PAPER); });
    put(g, looks.count('charm'), 27, 156); Font.wrap('LAND NEXT TO THE GUESTS TO CHARM THEM. THEY HEAD FOR BED, AND SEE THE MONSTERS AS STAFF. IT WEARS OFF, AND TAKES A WHILE TO COME BACK.', 194).forEach((l, i) => Font.draw(g, l, 54, 125 + i * 8, PAPER));
    ['garlic', 'candle', 'chicken'].forEach((k, i) => { const x = 40 + i * 80; put(g, looks.thing(k), x, 188); Font.draw(g, ['STOPS WOLVES,', 'BURNS A', 'GIVES BACK'][i], x, 190, PAPER, 1, 0.5); Font.draw(g, ['AND THE CHARM', 'MUMMY', 'A HEART'][i], x, 198, PAPER, 1, 0.5); }); Font.draw(g, 'BRING THESE TO A GUEST. MONSTERS SMASH THEM OUT OF FURNITURE.', VW / 2, 160, '#c080ff', 1, 0.5);
    if (since > 0.6 && time % 1 < 0.7) shout(g, 'PRESS THE BUTTON TO OPEN THE DOOR', VW / 2, 212, 1, '#ffffff');
  }
  function review(n) {
    if (last && n.id === 'pearl') return last.stars > 3 ? 'BEAT THE OWNER! HE FELL OVER BEAUTIFULLY.' : last.stars > 1 ? 'A NICE LITTLE FIGHT. SORRY ABOUT THE CASTLE.' : 'HE HARDLY TRIED. THE BED WAS NICE, THOUGH.';
    if (last && n.state === 'bed') return n.id === 'tuck' ? 'IT ALL FELL DOWN! CAN WE COME BACK?' : 'GOT UP FOR A SNACK, SAW A SHOW. GREAT SEATS.';
    if (n.id === 'pearl' && n.state === 'gone') return 'WOKE UP ON THE BUS. NEVER GOT TO OPEN MY HANDBAG.';
    if (n.id === 'pearl' && n.state === 'here') return 'NEVER FOUND MY BED. NEVER FOUND THE OWNER, EITHER.';
    if (n.state === 'gone') return pick2(n, ['WOKE UP ON THE BUS. WOULD NOT RECOMMEND.', 'CHECKED OUT EARLY. DO NOT REMEMBER WHY.']);
    if (n.state === 'here') return 'WALKED AROUND ALL NIGHT. NEVER FOUND MY ROOM.';
    if (n.scared) return 'THE OWNER JUMPED OUT AT ME. NICE CAPE, THOUGH.'; if (n.hits > 1) return 'THE BELLHOPS BITE. THE BED WAS SOFT.'; if (n.ate) return 'FOUND A CHICKEN. NOBODY COULD TELL ME WHY.'; if (n.hits) return 'A BIT DRAUGHTY. STAIRS EVERYWHERE.'; if (n.has === 'garlic') return 'FREE NECKLACE! SMELLS A LITTLE.';
    return pick2(n, ['SO QUIET! WE NEVER SAW ANY STAFF AT ALL.', 'PERFECT. WE ARE TELLING EVERYONE.']);
  }
  const pick2 = (n, list) => list[IDS.indexOf(n.id) % list.length];
  const star = (g, x, y, on) => { const c = on ? '#e8a020' : '#d0c4a8'; r(g, c, x + 3, y, 3, 9); r(g, c, x, y + 3, 9, 2); r(g, c, x + 1, y + 5, 7, 2); r(g, c, x + 1, y + 7, 2, 2); r(g, c, x + 6, y + 7, 2, 2); };
  const enough = n => (last && n.id === 'pearl' ? last.stars : stars(n));
  function book(g) {
    r(g, '#3a1c28', 0, 0, VW, VH); r(g, '#6a3038', 8, 8, 240, 196); r(g, PAPER, 14, 12, 228, 188); r(g, '#d8ccb0', 14, 196, 228, 4); Font.draw(g, 'GUEST BOOK', VW / 2, 20, '#8a2038', 3, 0.5);
    night.guests.forEach((n, i) => {
      if (since < 0.5 + i * 0.7) return; const y = 46 + i * 46, s = enough(n); r(g, '#d8ccb0', 22, y - 4, 212, 1); r(g, '#c8b890', 22, y, 24, 24); g.save(); g.beginPath(); g.rect(22, y, 24, 24); g.clip(); put(g, looks.face(n.id), 34, y + 19); g.restore();
      Font.draw(g, GUESTS[n.id].name, 52, y, INK, 2); for (let k = 0; k < 5; k++) star(g, 178 + k * 11, y, k < s); Font.wrap('"' + review(n) + '"', 180).forEach((l, k) => Font.draw(g, l, 52, y + 15 + k * 8, '#5a4a50'));
    });
    const beds = night.guests.filter(n => n.state === 'bed').length; if (since > 2.7) Font.draw(g, last ? 'PEARL HAS BOOKED FOR NEXT YEAR. HURRY!' : beds === 3 ? 'A FULL HOUSE! THE FIRST IN 100 YEARS.' : beds ? beds + ' OF 3 BEDS FILLED. ALMOST A HOTEL.' : 'THE SIGN STILL SAYS VACANCY.', VW / 2, 186, '#8a2038', 1, 0.5);
    if (since > 3 && time % 1 < 0.7) shout(g, 'PRESS THE BUTTON', VW / 2, 211, 1, '#ffffff');
  }

  function finale() { last = CastleVacancy.ending(night.guests.filter(n => n.id !== 'pearl' && n.state === 'bed').map(n => n.id), { shout, tune, crowd, GOLD, PAPER, heart }); turn('ending'); }
  function press() {
    if (page === 'ending') last.press(); else if (page === 'title') turn('how'); else if (page === 'how' && since > 0.4) pay(begin);
    else if (page === 'book') { if (since < 3) since = 3; else turn('title'); }
  }
  return {
    update(dt, pad) {
      time += dt; since += dt; shake = Math.max(0, shake - dt); posed = Math.max(0, posed - dt);
      if (page === 'ending') { last.update(dt, pad); if (last.done) { reward('ending', 50); turn('book'); tune([392, 494, 587, 784], 0.2, 0.04, 'triangle'); } return; }
      if (page !== 'play') { if (pad.hit.action) press(); return; }
      for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt; } bits = bits.filter(b => b.t > 0);
      for (const w of winds) { w.t -= dt; w.x += w.d * 260 * dt; } winds = winds.filter(w => w.t > 0);
      for (const b of bubbles) b.t -= dt; bubbles = bubbles.filter(b => b.t > 0 && b.who.state !== 'gone'); if (banner && (banner[1] -= dt) <= 0) banner = null;
      if (night.over) { if ((sleepy += dt) > 2) { sleepy = 0; if (night.guests.some(n => n.id === 'pearl' && n.state === 'bed')) { finale(); return; } turn('book'); tune([392, 494, 587, 784], 0.2, 0.04, 'triangle'); } return; }
      const hit = { ...pad.hit }; for (const n of ['action', 'fire']) { if (freeze > 0 && hit[n]) queued[n] = true; else if (freeze <= 0 && queued[n]) { hit[n] = true; queued[n] = false; } }
      if (freeze > 0) { freeze -= dt; return; }
      night.update(dt, { ...pad, hit }); look(1 - Math.exp(-7 * dt));
      const worst = Math.max(0, ...night.here().map(n => (night.danger(n) ? (n.hearts === 1 ? 0.7 : 0.35) : 0))); if (worst !== tense) { tense = worst; crowd.tension(worst); }
    },
    draw(g) {
      if (page === 'title') title(g); else if (page === 'how') how(g); else if (page === 'book') book(g); else if (page === 'ending') last.draw(g);
      else { world(g); hud(g); if (banner) shout(g, banner[0], VW / 2, 34, 2); if (night.over) shout(g, night.time ? 'GOOD NIGHT!' : 'DAWN!', VW / 2, 90, 4, night.time ? GOLD : '#ff9a5a'); }
    },
    tap: press,
    playing: () => page !== 'title',
    skip() { begin(); for (const n of night.guests) n.state = 'bed'; finale(); },      // straight to the ending, for dev-assets/play.html?castle-vacancy&ending
    state: () => ({ page, night, cam, since, last }),      // for testing
  };
};
