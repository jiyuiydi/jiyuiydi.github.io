'use strict';
// Castle Vacancy, the ending: what you see and hear when PEARL gets out of bed again. The rules of the fight are in duel.js.
//   CastleVacancy.ending(friends, tools) -> { update(dt, pad), draw(g), press(), done, stars, page }
//     friends: the ids of the others who are in bed. they get up to watch. tools: what castle-vacancy.js already has for drawing and noise
// Its pages:
//   visit    she comes to see the owner
//   rules    a good show, and then lose
//   fight    until he's lost
//   beaten   he makes the most of it
//   dawn     the castle falls down, as they always do, and a small bat starts picking up the bricks
CastleVacancy.ending = (friends, { shout, tune, crowd, GOLD, PAPER, heart }) => {
  const { duel, looks, FLOOR, FULL, LIVES, HEARTS, REACH, HIGH } = CastleVacancy, { r, INK, put } = looks, VW = 256, VH = 224;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), pick = list => list[Math.floor(Math.random() * list.length)];
  let page = 'visit', since = 0, time = 0, bits = [], winds = [], shake = 0, freeze = 0, banner = null, words = [], said = null, cheer = 0, spoken = -1, tense = 0;
  const it = { done: false, stars: 1, get page() { return page; }, press, update, draw }, queued = { action: false, fire: false };
  const turn = to => { page = to; since = 0; };
  const burst = (x, y, n, colors, fast = 90) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = fast * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0.4 + Math.random() * 0.4, c: pick(colors), s: Math.random() < 0.4 ? 3 : 2 }); } };
  const crack = () => { Sound.hiss(0.05, 0.09); Sound.tone(1400, 200, 0.07, 0.06); };

  const TRICKS = { claw: ['OOH!', 'NICE CLAW!'], hit: ['WHIPPED!', 'RIGHT ON THE CAPE!'], dodge: ['CLOSE ONE!', 'MISSED!'], swoop: ['MIND THE HAIR!', 'WHAT A SWOOP!'], wind: ['SO WINDY!', 'DRAMATIC!'] };
  function tell(what, d) {
    const { me, she } = fight;
    if (what === 'bat') { burst(me.x, me.y - 14, 5, ['#5a3078', '#8a50a8'], 50); Sound.tone(300, 620, 0.09, 0.025, 'triangle'); }
    if (what === 'land') { burst(me.x, me.y - 10, 4, ['#5a3078', '#8a50a8'], 40); Sound.tone(420, 200, 0.08, 0.02, 'triangle'); }
    if (what === 'strike') Sound.hiss(0.08, 0.025);
    if (what === 'gust') { for (let i = 0; i < 9; i++) winds.push({ x: me.x + me.face * (10 + Math.random() * 20), y: me.y - 4 - i * 5 + Math.random() * 6, d: me.face, t: 0.3 + Math.random() * 0.15 }); Sound.hiss(0.35, 0.05); }
    if (what === 'wind') Sound.tone(260, 420, 0.25, 0.03);
    if (what === 'crack') crack();
    if (what === 'jump') Sound.tone(240, 520, 0.18, 0.035);
    if (what === 'rummage') { said = [she, pick(['PEPPERMINT, DEAR?', 'CATCH!', 'IT IS IN HERE SOMEWHERE.']), 1.3]; Sound.tone(300, 340, 0.1, 0.03); }
    if (what === 'toss') Sound.tone(420, 720, 0.12, 0.03);
    if (what === 'puff') burst(d.x, d.y, 6, ['#ffffff', '#ff5a70'], 60);
    if (what === 'claw') { freeze = 0.08; shake = 0.15; burst(she.x, she.y - 20, 9, ['#ff8ab0', '#ffffff'], 100); Sound.tone(420, 140, 0.2, 0.07); }
    if (what === 'struck') { freeze = 0.1; shake = 0.2; burst(me.x, me.y - 18, 10, ['#ffffff', GOLD], 120); Sound.tone(190, 60, 0.2, 0.09, 'triangle'); }
    if (what === 'trick') {
      const old = d.same > 1 ? 'AGAIN?' : d.same ? 'SEEN IT.' : null, who = d.kind === 'claw' || d.kind === 'wind' ? she : me;
      words.push({ x: clamp(who.x, 40, VW - 40), y: who.y - 52, text: old || pick(TRICKS[d.kind]), c: old ? '#8a80a8' : GOLD, t: 0.9 }); if (!d.same) { cheer = 0.7; crowd.victory(0.3); tune([523, 659], 0.06, 0.025); }
    }
    if (what === 'full') { banner = ['NOW LET HER WIN!', 99]; cheer = 1.5; tune([523, 659, 784, 1047], 0.12, 0.04); crowd.victory(0.6); }
    if (what === 'yawn') { said = [she, pick(['IS THAT ALL, DEAR?', 'MY SHOWS ARE BETTER THAN THIS.', 'SHALL I START WITHOUT YOU?']), 2]; }
    if (what === 'faint') { banner = ['OH NO! YOU ARE WINNING!', 2.8]; Sound.groan(0.6); crowd.loss(0.5); }
    if (what === 'again') { said = [she, 'OH, THAT WAS LOVELY. AGAIN!', 2]; tune([392, 523], 0.1, 0.03); }
    if (what === 'over') { it.stars = fight.stars(); banner = null; words = []; said = null; tense = 0; crowd.tension(0); crowd.victory(it.stars / 5); freeze = 0.35; turn('beaten'); crack(); }
  }
  let fight = duel(friends.length, tell);

  // ---- what they say, and when. each line is [seconds, who, text] ----
  const VISIT = [[1.2, 'count', 'IN BED. ALL QUIET. AT LAST.'], [3.6, 'pearl', 'YOO-HOO! ARE YOU THE OWNER?'], [6, 'count', 'IS SOMETHING WRONG WITH THE ROOM?'], [8.4, 'pearl', 'THE ROOM IS LOVELY, DEAR.'], [10.6, 'pearl', 'BUT MY FAMILY ALWAYS DOES THIS.']], WHIP = 12.6, READY = 14.2;
  const BEATEN = [[0.6, 'count', () => (it.stars > 3 ? 'OH, NO! BEATEN! HOWEVER DID YOU?' : it.stars > 1 ? 'OH NO. I AM. ER. BEATEN.' : 'OW. IS IT OVER?')], [3, 'pearl', () => (it.stars > 3 ? 'WHAT A LOVELY FIGHT!' : it.stars > 1 ? 'YOU DID YOUR BEST, DEAR.' : 'OH. WELL. NEVER MIND.')], [5, 'count', 'MIND YOUR HEADS, PLEASE.']], FALL = 6.6;
  const line = (list, long = 2.1) => { const n = list.findIndex(l => since >= l[0] && since < l[0] + long); if (n >= 0 && n !== spoken) { Sound.tone(list[n][1] === 'count' ? 180 : 420, list[n][1] === 'count' ? 160 : 460, 0.08, 0.03); } spoken = n; return n < 0 ? null : list[n]; };
  const text = l => (typeof l[2] === 'function' ? l[2]() : l[2]);

  function press() {
    if (page === 'visit') { if (since > 0.5) { tune([392, 523], 0.08, 0.03); turn('rules'); } }
    else if (page === 'rules') { if (since > 0.6) { fight = duel(friends.length, tell); banner = ['MAKE IT GOOD!', 1.6]; crack(); turn('fight'); } }
    else if (page === 'dawn' && since > 11) it.done = true;
  }
  const sparkle = dt => {
    for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt; } bits = bits.filter(b => b.t > 0);
    for (const w of winds) { w.t -= dt; w.x += w.d * 260 * dt; } winds = winds.filter(w => w.t > 0);
    for (const w of words) { w.t -= dt; w.y -= 14 * dt; } words = words.filter(w => w.t > 0);
  };
  function update(dt, pad) {
    time += dt; shake = Math.max(0, shake - dt); cheer = Math.max(0, cheer - dt); sparkle(dt);
    if (page === 'fight') {
      const hit = { ...pad.hit }; for (const n of ['action', 'fire']) { if (freeze > 0 && hit[n]) queued[n] = true; else if (freeze <= 0 && queued[n]) { hit[n] = true; queued[n] = false; } }
      if (freeze > 0) { freeze -= dt; return; }
      if (banner && (banner[1] -= dt) <= 0) banner = null; if (said && (said[2] -= dt) <= 0) said = null;
      fight.update(dt, { ...pad, hit });
      const now = page !== 'fight' ? 0 : fight.full() ? 1 : fight.me.lives === 1 ? 0.6 : 0.3; if (now !== tense) { tense = now; crowd.tension(now); }
      return;
    }
    if (freeze > 0) { freeze -= dt; return; }
    const was = since, at = t => was < t && since >= t; since += dt;
    if (pad.hit.action && page !== 'beaten') { press(); return; }
    if (page === 'visit') { if (at(WHIP)) { crack(); shake = 0.2; } if (since > READY) turn('rules'); }
    if (page === 'beaten') {
      for (const t of [0.1, 0.5, 0.9]) if (at(t)) { burst(fight.me.x, FLOOR - 24, 14, ['#5a3078', '#8a50a8', '#e85828', GOLD], 130); Sound.tone(260, 50, 0.4, 0.06); }
      if (since > 5) { shake = 0.3; if (Math.random() < dt * 14) { burst(Math.random() * VW, 20, 3, ['#6a5880', '#a890b8'], 40); Sound.tone(60 + Math.random() * 30, 40, 0.2, 0.06); } }
      if (since > FALL) { bits = []; turn('dawn'); }
    }
    if (page === 'dawn') {
      PARTS.forEach(part => { if (at(part.t)) { shake = 0.25; Sound.tone(90, 30, 0.5, 0.09); Sound.hiss(0.5, 0.05); } if (at(part.t + 0.7)) burst(part.x + part.w / 2, GROUND - 4, 16, ['#8a78a0', '#c0b0d0', '#5a4870'], 80); });
      if (at(6.2)) tune([392, 494, 587, 784, 988], 0.2, 0.035, 'triangle');
      for (let i = 0; i < 5; i++) if (at(BUILD + i * TRIP + TRIP * 0.9)) Sound.tone(500 + i * 60, 420 + i * 60, 0.06, 0.035);
    }
  }

  // ---- drawing ----
  function bubble(g, x, low, words, wide = 150) {
    const lines = Font.wrap(words, wide), w = Math.max(...lines.map(l => Font.width(l))) + 9, h = lines.length * 8 + 5, left = clamp(Math.round(x - w / 2), 3, VW - w - 3), y = low - h;
    r(g, INK, left - 1, y - 1, w + 2, h + 2); r(g, '#ffffff', left, y, w, h); r(g, INK, x - 2, low, 5, 4); r(g, '#ffffff', x - 1, low - 1, 3, 4); lines.forEach((l, i) => Font.draw(g, l, left + w / 2 + 0.5, y + 3 + i * 8, INK, 1, 0.5));
  }
  // The whip, from her hand at x, y. k: 0 is curled up behind her, 1 is all the way out
  function whip(g, x, y, dir, k) {
    const at = [];
    if (k < 1) for (let i = 0; i < 22; i++) { const a = i / 22 * 5 + time * 5, n = 3 + i * 0.35; at.push([x - dir * (6 + i * 0.5) + Math.cos(a) * n, y - 6 + Math.sin(a) * n * 0.7]); }
    else for (let i = 0; i <= REACH - 12; i += 2) at.push([x + dir * i, y + Math.sin(i / 7 + time * 40) * 1.6 * (1 - i / REACH)]);
    for (const [a, b] of at) r(g, INK, a - 1, b - 1, 4, 4); for (const [i, [a, b]] of at.entries()) r(g, i % 4 < 2 ? '#c88040' : '#f0b060', a, b, 2, 2);
    if (k === 1) { const [a, b] = at[at.length - 1]; r(g, INK, a - 2, b - 2, 6, 6); r(g, '#ffffff', a - 1, b - 1, 4, 4); }
  }
  function pearl(g, she) {
    if (she.sore && she.doing !== 'down' && time % 0.14 < 0.05) return;
    if (she.doing === 'down') { g.save(); g.translate(Math.round(she.x), FLOOR - 7); g.rotate(-Math.PI / 2); put(g, looks.guest('pearl', 'stand'), 0, 16); g.restore(); for (let i = 0; i < 3; i++) { const a = time * 4 + i * 2.1; r(g, GOLD, she.x - 14 + Math.cos(a) * 9, FLOOR - 24 + Math.sin(a) * 3, 2, 2); } return; }
    const back = she.doing === 'wind' || she.doing === 'toss' || she.doing === 'jump', out = she.doing === 'crack', pose = back ? 'wind' : out ? 'crack' : she.doing === 'hurt' ? 'ouch' : she.moving && she.doing === 'walk' && time * 5 % 1 < 0.5 ? 'walk' : 'stand';
    put(g, looks.guest('pearl', pose), she.x, she.y, she.dir);
    if (she.doing === 'wind' || she.doing === 'jump') whip(g, she.x - she.dir * 7, she.y - 26, she.dir, 0); else if (out) whip(g, she.x + she.dir * 12, she.y - HIGH, she.dir, 1); else if (she.doing !== 'hurt') { r(g, INK, she.x + she.dir * 2 - 1, she.y - 14, 5, 9); r(g, '#c88040', she.x + she.dir * 2, she.y - 13, 3, 7); r(g, '#f0b060', she.x + she.dir * 2, she.y - 11, 3, 1); }
    if (she.doing === 'wind') shout(g, '!', she.x, she.y - 50, 2, '#ff5a4a');
  }
  function count(g, me) {
    if (me.sore > 0.1 && time % 0.14 < 0.05) return;
    if (me.air) { put(g, looks.bat(time * 9 % 1 < 0.5), me.x, me.y - 6 + Math.sin(time * 8), me.face); return; }
    put(g, looks.count(me.strike > 0.1 ? 'strike' : me.moving && time * 7 % 1 < 0.5 ? 'walk' : 'stand'), me.x, me.y, me.face);
  }
  function watching(g) {                                      // from the balcony, in front of the dark and behind the rail
    g.save(); g.beginPath(); g.rect(84, 60, 88, 62); g.clip();
    friends.forEach((id, i) => { const x = 128 + (i - (friends.length - 1) / 2) * 36, up = cheer > 0, hop = up ? Math.abs(Math.sin(time * 9 + i)) * 5 : 0; if (id === 'tuck') looks.balloon(g, x, 126 - hop, 1, time); put(g, looks.guest(id, up ? 'ouch' : 'stand'), x, (id === 'tuck' ? 118 : 122) - hop, i ? -1 : 1); });
    g.restore(); looks.rail(g);
  }
  function room(g) { g.drawImage(looks.hall(), 0, 0); watching(g); for (const x of [72, 184]) { r(g, 'rgba(255,170,60,.08)', x - 16, 76, 33, 33); r(g, '#c89838', x - 2, 92, 5, 12); looks.flame(g, x, 90, time); } }
  function hud(g) {
    const { me, she, show } = fight, full = fight.full();
    r(g, INK, 0, 0, VW, 20); r(g, '#4a3c60', 0, 19, VW, 1);
    Font.draw(g, 'PEARL', 4, 3, '#ff8ab0'); for (let i = 0; i < HEARTS; i++) heart(g, 4 + i * 7, 11, i < she.hearts);
    Font.draw(g, 'THE COUNT', VW - 4, 3, '#c080ff', 1, 1); for (let i = 0; i < LIVES; i++) heart(g, VW - 10 - i * 7, 11, i < me.lives);
    Font.draw(g, full ? 'A WONDERFUL SHOW!' : 'THE SHOW', 124, 3, full && time % 0.4 < 0.2 ? '#ffffff' : GOLD, 1, 0.5); r(g, '#3a3050', 72, 11, 104, 6); r(g, full ? (time % 0.4 < 0.2 ? '#ffffff' : GOLD) : '#e8a020', 74, 12, 100 * show / FULL, 4); for (let i = 1; i < 4; i++) r(g, INK, 73 + i * 25, 11, 1, 6);
  }
  function fightPage(g) {
    room(g); const { me, she, mints } = fight;
    pearl(g, she); count(g, me);
    for (const m of mints) { r(g, INK, m.x - 4, m.y - 4, 8, 8); r(g, '#ffffff', m.x - 3, m.y - 3, 6, 6); r(g, '#ff4a60', m.x - 3 + Math.floor(time * 12) % 3 * 2, m.y - 3, 2, 6); }
    for (const w of winds) r(g, 'rgba(220,240,255,.8)', w.x, w.y, 16, 1); for (const b of bits) r(g, b.c, b.x, b.y, b.s, b.s);
    for (const w of words) shout(g, w.text, w.x, w.y, 1, w.c);
    if (said && she.doing !== 'down') bubble(g, she.x, she.y - 46, said[1]);
  }
  function visit(g) {
    const walk = clamp((since - 3) / 2.4, 0, 1), px = -14 + walk * 92, me = { x: 196, y: FLOOR, face: -1, moving: false, strike: 0, sore: 0 }; room(g); count(g, me);
    if (since < WHIP) put(g, looks.guest('pearl', walk > 0 && walk < 1 && time * 5 % 1 < 0.5 ? 'walk' : 'stand'), px, FLOOR); else { const out = since < WHIP + 0.25; pearl(g, { x: px, y: FLOOR, dir: 1, doing: out ? 'crack' : 'walk', sore: 0 }); if (since > WHIP + 0.4) { put(g, looks.count('charm'), 196, FLOOR, -1); shout(g, '!', 196, FLOOR - 60, 3, '#ff5a4a'); } }
    const l = line(VISIT); if (l) bubble(g, l[1] === 'count' ? 196 : px, FLOOR - 46, text(l));
    for (const b of bits) r(g, b.c, b.x, b.y, b.s, b.s);
  }
  function rules(g) {
    r(g, '#1a1230', 0, 0, VW, VH); r(g, '#e84058', 0, 0, VW, 2); shout(g, 'YOU ARE THE LAST BOSS', VW / 2, 12, 2, GOLD);
    put(g, looks.guest('pearl', 'crack'), 60, 82); whip(g, 72, 60, 1, 1); put(g, looks.count('charm'), 176, 82, -1);
    let y = 94; const say = (words, color = PAPER) => { for (const l of Font.wrap(words, 226)) { Font.draw(g, l, VW / 2, y, color, 1, 0.5); y += 9; } y += 4; };
    say('PEARL CAME ALL THIS WAY TO BEAT A VAMPIRE. SHE IS YOUR GUEST. GIVE HER A GOOD FIGHT, AND THEN LOSE.');
    say('STRIKE, BLOW, SWOOP CLOSE OVER HER HEAD, AND GET OUT OF THE WAY AT THE LAST MOMENT. EVEN BEING HIT IS GOOD.'); say('THE SAME TRICK TWICE IS HALF THE FUN.', '#c080ff');
    say('WHEN THE SHOW IS AS GOOD AS IT GETS, LET HER HIT YOU.', GOLD); say('AND WHATEVER YOU DO, DO NOT WIN.', '#ff8ab0');
    if (since > 0.6 && time % 1 < 0.7) shout(g, 'PRESS THE BUTTON', VW / 2, 212, 1, '#ffffff');
  }
  function beaten(g) {
    const { me, she } = fight, down = clamp((since - 1.6) / 2.6, 0, 1); room(g);
    put(g, looks.guest('pearl', since > 3 && since < 5 && it.stars > 3 ? 'ouch' : 'stand'), she.x, FLOOR, she.x < me.x ? 1 : -1);
    g.save(); g.beginPath(); g.rect(0, 0, VW, FLOOR + 1); g.clip(); put(g, looks.count('charm'), me.x + (since > 1 && since < 4.2 ? Math.sin(time * 30) * 1.5 : 0), FLOOR + down * 13, she.x < me.x ? -1 : 1); g.restore();      // down he goes, slowly, with both arms out
    for (const b of bits) r(g, b.c, b.x, b.y, b.s, b.s);
    const l = line(BEATEN); if (l) bubble(g, l[1] === 'count' ? me.x : she.x, FLOOR - 46 + (l[1] === 'count' ? down * 13 : 0), text(l));
  }

  // The castle from outside, in pieces that fall one after another. t: when
  const GROUND = 158, BUILD = 7.6, TRIP = 1.5, PARTS = [{ x: 24, w: 20, h: 62, roof: 22, t: 1.2 }, { x: 112, w: 18, h: 54, roof: 18, t: 1.9 }, { x: 44, w: 30, h: 40, t: 2.6 }, { x: 92, w: 22, h: 44, t: 3.1 }, { x: 70, w: 24, h: 84, roof: 26, t: 3.9 }];
  function dawn(g) {
    const light = clamp(since / 8, 0, 1), mix = (a, b) => a.map((n, i) => Math.round(n + (b[i] - n) * light)), NIGHT = [[20, 16, 52], [40, 26, 78], [74, 40, 96], [112, 56, 104], [140, 72, 104]], DAY = [[92, 140, 206], [150, 178, 216], [232, 190, 180], [255, 204, 140], [255, 226, 160]];
    NIGHT.forEach((c, i) => r(g, 'rgb(' + mix(c, DAY[i]) + ')', 0, i * 34, VW, 34)); const sy = GROUND + 14 - light * 40; for (let j = -15; j <= 15; j++) { const k = Math.round(Math.sqrt(225 - j * j)); if (sy + j < GROUND) r(g, '#fff4c0', 200 - k, sy + j, k * 2, 1); }
    const wall = '#3a2c58', lit = '#54407a';
    for (const part of PARTS) {
      const gone = Math.max(0, since - part.t), y = GROUND - part.h + gone * gone * 130 + gone * 10, wobble = gone ? Math.sin(time * 40) * 1.5 : 0; if (y > GROUND) continue;
      g.save(); g.beginPath(); g.rect(0, 0, VW, GROUND); g.clip(); r(g, wall, part.x + wobble, y, part.w, part.h); r(g, lit, part.x + part.w - 3 + wobble, y, 3, part.h);
      if (part.roof) for (let j = 0; j < part.roof; j++) r(g, j % 4 ? '#7a2844' : '#5a1c34', part.x + part.w / 2 - (part.w / 2 + 3) * j / part.roof + wobble, y - part.roof + j, (part.w + 6) * j / part.roof, 1); else for (let i = 0; i < part.w; i += 7) r(g, wall, part.x + i + wobble, y - 4, 4, 4);
      for (let j = 10; j < part.h - 6; j += 16) r(g, '#ffc850', part.x + part.w / 2 - 2 + wobble, y + j, 4, 7); g.restore();
    }
    const heap = clamp((since - 2) / 3, 0, 1); for (let i = 0; i < 26; i++) { const a = 26 + i * 37 % 98, high = (1 - Math.abs(a - 78) / 60) * 20 * heap; if (heap > 0.1) { r(g, ['#3a2c58', '#4a3a6a', '#5a487c'][i % 3], a, GROUND - high * (i * 13 % 10) / 10 - 5, 10, 6); } }
    for (let x = 0; x < VW; x++) r(g, 'rgb(' + mix([24, 34, 38], [70, 130, 76]) + ')', x, GROUND - 1 + Math.sin(x / 40) * 2, 1, VH); for (let x = 0; x < VW; x++) { const y = 196 - Math.sin((x - 60) / 82) * 12; r(g, 'rgb(' + mix([14, 22, 28], [44, 98, 60]) + ')', x, y, 1, VH - y); }
    // The sign is still standing
    r(g, INK, 18, GROUND - 8, 3, 20); r(g, INK, 2, GROUND - 12, 40, 13); r(g, GOLD, 3, GROUND - 11, 38, 11); Font.draw(g, 'VACANCY', 22, GROUND - 8, INK, 1, 0.5);
    // One brick at a time
    const trips = (since - BUILD) / TRIP, laid = clamp(Math.floor(trips + 0.1), 0, 5), spot = n => [142 + n % 3 * 11 + (n > 2 ? 6 : 0), GROUND - 1 - (n > 2 ? 7 : 0)], brick = (x, y) => { r(g, INK, x - 6, y - 6, 12, 8); r(g, '#8a78a0', x - 5, y - 5, 10, 6); r(g, '#b8a8c8', x - 5, y - 5, 10, 1); };
    for (let n = 0; n < laid; n++) brick(...spot(n));
    if (since > BUILD - 1.5) {
      const n = Math.min(4, Math.max(0, Math.floor(trips))), k = trips - Math.floor(trips), [tx, ty] = spot(n), from = [92, GROUND - 22], rest = trips >= 5; let x, y, has = false;
      if (rest) { x = 158; y = GROUND - 26 + Math.sin(time * 3) * 2; } else if (trips < 0) { const e = clamp(1 + trips * TRIP / 1.5, 0, 1); x = 92; y = 20 + (from[1] - 20) * e; } else { const e = k < 0.7 ? k / 0.7 : 1 - (k - 0.7) / 0.3; x = from[0] + (tx - from[0]) * e; y = from[1] + (ty - 14 - from[1]) * e - Math.sin(e * Math.PI) * 26; has = k < 0.9 && k < 0.72; }
      if (has) brick(x, y + 9); put(g, looks.bat(time * 9 % 1 < 0.5), x, y + 4, k < 0.7 ? 1 : -1);
    }
    const hill = [['hank', 176], ['pearl', 204], ['tuck', 232]]; for (const [id, x] of hill) { const hop = id === 'tuck' && since > 5 ? Math.abs(Math.sin(time * 7)) * 5 : 0, y = 216 - hop; if (id === 'tuck') looks.balloon(g, x, y, -1, time); put(g, looks.guest(id, id === 'tuck' && since > 5 ? 'ouch' : 'stand'), x, y, -1); }
    for (const b of bits) r(g, b.c, b.x, b.y, b.s, b.s);
    const l = line([[0.3, 'hank', 'EVERYBODY OUT? GOOD.'], [4.8, 'tuck', 'AGAIN! AGAIN!'], [7.4, 'pearl', 'THEY ALWAYS FALL DOWN, DEAR.'], [9.8, 'pearl', 'AND THEY ALWAYS COME BACK.']], 2.2); if (l) bubble(g, { hank: 176, pearl: 204, tuck: 232 }[l[1]], l[1] === 'tuck' ? 160 : 170, l[2]);
    if (since > 11) { shout(g, 'THE END', VW / 2, 22, 5); shout(g, 'OF THE CASTLE. FOR NOW.', VW / 2, 56, 1, '#ffffff'); if (time % 1 < 0.7) shout(g, 'PRESS THE BUTTON', VW / 2, 72, 1, '#ffffff'); }
  }
  function draw(g) {
    g.save(); if (shake) g.translate(Math.round(Math.sin(time * 95) * shake * 8), Math.round(Math.cos(time * 80) * shake * 6));
    ({ visit, rules, fight: fightPage, beaten, dawn })[page](g); g.restore();
    if (page === 'fight') { hud(g); if (banner) shout(g, banner[0], VW / 2, 34, 2, fight.full() && time % 0.5 < 0.25 ? '#ffffff' : GOLD); }
  }
  it.fight = () => fight;                                     // for testing
  return it;
};
