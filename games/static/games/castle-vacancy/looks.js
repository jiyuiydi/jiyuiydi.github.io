'use strict';
// Castle Vacancy, what everyone and everything looks like. Each picture is drawn once, gets a dark outline, and is kept.
// looks.who(g, x, y, ...) stands them on y, with x in the middle. dir: 1 is right, -1 is left.
CastleVacancy.looks = (() => {
  const { W, H, RISE, STAIRS, BED, level } = CastleVacancy, INK = '#0e0a18', kept = {};
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function picture(key, w, h, paint) {
    if (kept[key]) return kept[key];
    const flat = makeCanvas(w, h); paint((c, x, y, a = 1, b = 1) => r(flat.getContext('2d'), c, x, y, a, b));
    const dark = makeCanvas(w, h), d = dark.getContext('2d'); d.drawImage(flat, 0, 0); d.globalCompositeOperation = 'source-in'; r(d, INK, 0, 0, w, h);
    const out = makeCanvas(w, h), g = out.getContext('2d'); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(dark, i, j); g.drawImage(flat, 0, 0);
    return kept[key] = out;
  }
  function put(g, pic, x, y, dir = 1) { x = Math.round(x); y = Math.round(y); if (dir > 0) g.drawImage(pic, x - pic.width / 2, y - pic.height + 1); else { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(pic, -pic.width / 2, y - pic.height + 1); g.restore(); } }

  // ---- the Count: a nervous host, with his best cape, a towel over his arm, and a name tag ----
  const count = pose => picture('count' + pose, 52, 44, p => {
    const step = pose === 'walk' ? 2 : 0, up = pose === 'carry' || pose === 'carrywalk', hit = pose === 'strike', charm = pose === 'charm', x = 26, legs = pose === 'carrywalk' ? 2 : step;
    if (charm) for (let j = 0; j < 24; j++) { const w = Math.round(21 - Math.abs(j - 5) * 0.7); p('#3a1c50', x - w, 15 + j, w * 2); p('#b02840', x - w + 2, 16 + j, w * 2 - 4); p('#e05060', x - w + 2 + j % 5 * 3, 16 + j, 1); }      // the cape, wide open
    else for (let j = 0; j < 27; j++) { const w = 5 + j / 5 + step * j / 14; p('#3a1c50', x - w - 1, 15 + j, w + 4); p('#5a3078', x - w - 1, 15 + j, 2); if (j > 8) p('#b02840', x + 2 - j / 14, 15 + j, 2); }
    p('#201c38', x - 4 - legs, 32, 4, 9); p('#2c2850', x + 1 + legs, 32, 4, 9); p('#0a0814', x - 4 - legs, 40, 5, 3); p('#0a0814', x + 1 + legs, 40, 6, 3);
    p('#2c2850', x - 4, 17, 9, 16); p('#8a2840', x - 1, 18, 6, 12); p('#c0485c', x + 3, 18, 1, 12); p('#ffffff', x + 1, 17, 3, 4); p('#e02840', x, 18, 5, 2); p('#ffd050', x - 1, 23, 3, 2);      // waistcoat, bow tie, name tag
    p('#b02840', x - 7, 11, 3, 8); p('#3a1c50', x - 8, 10, 2, 9); p('#b02840', x + 5, 13, 2, 5);      // the collar
    p('#d8dcec', x - 4, 5, 10, 11); p('#f4f4ff', x, 7, 6, 7); p('#1c1830', x - 5, 2, 11, 5); p('#1c1830', x - 5, 6, 3, 6); p('#1c1830', x + 2, 7, 2, 1); p('#48407a', x - 3, 3, 6, 1);      // widow's peak
    p('#d8dcec', x - 3, 9, 2, 3); p('#d82840', x + 1, 9, 1, 2); p('#d82840', x + 4, 9, 1, 2); p('#1c1830', x, 8, 2, 1); p('#1c1830', x + 4, 8, 2, 1); p('#d8dcec', x + 6, 11, 2, 1); p('#5a2038', x + 1, 13, 4, 1); p('#ffffff', x + 1, 14); p('#ffffff', x + 4, 14);      // a very polite smile
    if (up) { p('#2c2850', x - 6, 5, 3, 14); p('#2c2850', x + 6, 5, 3, 14); p('#f4f4ff', x - 6, 1, 3, 4); p('#f4f4ff', x + 6, 1, 3, 4); }
    else if (hit) { p('#2c2850', x + 4, 19, 11, 4); p('#ffffff', x + 14, 19, 2, 4); p('#f4f4ff', x + 16, 18, 4, 5); p('#f4f4ff', x + 20, 17, 2); p('#f4f4ff', x + 21, 20, 2); p('#f4f4ff', x + 20, 23, 2); }
    else if (charm) { p('#2c2850', x - 15, 16, 12, 3); p('#2c2850', x + 5, 16, 12, 3); p('#f4f4ff', x - 18, 14, 3, 5); p('#f4f4ff', x + 17, 14, 3, 5); }
    else { p('#2c2850', x + 3, 20, 4, 6); p('#2c2850', x + 4, 24, 7, 3); p('#f4f4ff', x + 11, 23, 3, 4); p('#ffffff', x + 6, 22, 4, 11); p('#c8d0e8', x + 6, 30, 4, 1); p('#c8d0e8', x + 9, 23, 1, 9); }      // the towel
  });
  const bat = up => picture('bat' + up, 34, 24, p => {
    for (let i = 0; i < 13; i++) { const y = up ? 11 - i * 0.7 + (i > 8 ? (i - 8) * 1.2 : 0) : 9 + i * 0.5, h = 7 - i * 0.35 - (i % 4 === 3 ? 2 : 0); p('#5a3078', 19 + i, y, 1, h); p('#5a3078', 14 - i, y, 1, h); p('#8a50a8', 19 + i, y); p('#8a50a8', 14 - i, y); }
    p('#3a1c50', 13, 7, 8, 11); p('#5a3078', 14, 8, 6, 5); p('#3a1c50', 13, 4, 2, 4); p('#3a1c50', 19, 4, 2, 4); p('#ffd050', 15, 9, 1, 2); p('#ffd050', 18, 9, 1, 2); p('#ffffff', 15, 13); p('#ffffff', 18, 13); p('#e02840', 15, 15, 1, 2); p('#e02840', 18, 15, 1, 2); p('#e02840', 16, 15, 2);      // it keeps the bow tie
  });

  // ---- the guests ----
  const GUESTS = {
    pearl: { name: 'PEARL', color: '#ff8ab0', face(p, x, y) { p('#e8e4f0', x - 5, y - 3, 9, 6); p('#e8e4f0', x - 7, y - 5, 5, 5); p('#c0b8d0', x - 6, y - 4, 2, 2); p('#f0c8a0', x - 2, y, 7, 7); p('#e8e4f0', x - 4, y, 3, 5); p('#38a0c8', x, y + 1, 3, 3); p('#38a0c8', x + 4, y + 1, 2, 3); p('#ffffff', x + 1, y + 2); p('#d04060', x + 2, y + 5, 2); } },
    hank: { name: 'HANK', color: '#58d088', face(p, x, y) { p('#e8c868', x - 7, y - 1, 15, 2); p('#e8c868', x - 4, y - 5, 9, 4); p('#c04838', x - 4, y - 2, 9); p('#9a6038', x - 3, y + 1, 8, 6); p('#3a2018', x - 4, y + 1, 2, 4); p('#1c1830', x + 1, y + 2); p('#1c1830', x + 4, y + 2); p('#3a2018', x, y + 4, 6, 2); } },
    tuck: { name: 'TUCK', color: '#ffc040', face(p, x, y) { p('#e04838', x - 4, y - 3, 9, 4); p('#e04838', x - 7, y, 4, 2); p('#ff8070', x - 2, y - 3, 4); p('#e8b080', x - 3, y + 1, 8, 6); p('#c06830', x - 4, y + 1, 2, 3); p('#1c1830', x + 1, y + 2, 1, 2); p('#1c1830', x + 4, y + 2, 1, 2); p('#ffffff', x + 1, y + 5, 3); } },
  };
  const guest = (id, pose) => picture(id + pose, 34, 44, p => {
    const x = 16, s = { walk: 2, run: 4, crack: 2 }[pose] || 0, up = pose === 'run' || pose === 'ouch', arms = (skin, sleeve, y) => { if (pose === 'wind') { p(sleeve, x - 6, y - 2, 6, 4); p(skin, x - 9, y - 6, 4, 5); } else if (pose === 'crack') { p(sleeve, x + 1, y, 8, 4); p(skin, x + 9, y, 4, 4); } else if (up) { p(sleeve, x - 7, y - 4, 3, 6); p(skin, x - 7, y - 9, 3, 5); p(sleeve, x + 6, y - 4, 3, 6); p(skin, x + 7, y - 9, 3, 5); } else { p(sleeve, x - 1, y, 4, 6); p(skin, x + 1, y + 6, 3, 4); } };
    if (id === 'pearl') { p('#e8c0a0', x - 3 - s, 36, 3, 5); p('#e8c0a0', x + 2 + s, 36, 3, 5); p('#7a4058', x - 4 - s, 41, 5, 2); p('#7a4058', x + 2 + s, 41, 5, 2); p('#7850a0', x - 5, 29, 11, 8); p('#9068b8', x - 5, 29, 11, 2); p('#ff8ab0', x - 5, 19, 10, 11); p('#ffb8d0', x + 3, 19, 2, 11); p('#ffffff', x + 1, 19, 2, 2); p('#5a4038', x - 9, 26, 5, 6); p('#e8c868', x - 7, 26); p('#201c30', x - 1, 23, 7, 5); p('#90a0c0', x + 3, 24, 3, 3); arms('#f0c8a0', '#e06890', 20); }      // a camera, on her best cardigan
    if (id === 'hank') { p('#9a6038', x - 4 - s, 33, 4, 8); p('#9a6038', x + 2 + s, 33, 4, 8); p('#ffffff', x - 4 - s, 38, 4, 3); p('#ffffff', x + 2 + s, 38, 4, 3); p('#8a5a30', x - 4 - s, 41, 5, 2); p('#8a5a30', x + 2 + s, 41, 5, 2); p('#d8c088', x - 5, 29, 11, 6); p('#28a070', x - 6, 16, 12, 14); for (const [a, b] of [[-4, 18], [1, 20], [-3, 24], [3, 26], [-1, 27], [3, 17]]) { p('#ffd850', x + a, b, 2, 2); p('#ff6858', x + a, b); } arms('#9a6038', '#28a070', 18); if (!up) { p('#f4ecd0', x + 4, 21, 8, 7); p('#d05848', x + 6, 22, 1, 4); p('#5090c8', x + 8, 24, 3, 2); } }      // and the map is upside down
    if (id === 'tuck') { p('#4070c0', x - 3 - s, 36, 3, 5); p('#4070c0', x + 1 + s, 36, 3, 5); p('#f4f4ff', x - 3 - s, 41, 4, 2); p('#f4f4ff', x + 1 + s, 41, 4, 2); p('#ffc040', x - 4, 27, 9, 10); p('#e08030', x - 4, 30, 9, 2); p('#7048a0', x - 6, 27, 3, 7); arms('#e8b080', '#ffc040', 28); }
    GUESTS[id].face(p, x, { pearl: 12, hank: 9, tuck: 20 }[id]); if (up) p('#5a1828', x + 1, { pearl: 17, hank: 14, tuck: 25 }[id], 3, 2);
  });
  function balloon(g, x, y, dir, time) { const bx = x - dir * 7 + Math.sin(time * 2) * 3, by = y - 45 + Math.sin(time * 1.7) * 2; for (let i = 0; i < 24; i++) r(g, '#c8c4d8', x - dir * 3 + (bx - x + dir * 3) * i / 24, y - 16 - i, 1, 1); r(g, INK, bx - 5, by - 7, 11, 13); r(g, '#ff5a70', bx - 4, by - 6, 9, 11); r(g, '#ffb0b8', bx - 3, by - 5, 2, 4); }
  const face = id => picture('face' + id, 18, 16, p => GUESTS[id].face(p, 8, 7));

  // ---- the monsters. staff: what they look like to someone who's charmed ----
  const cap = (p, x, y) => { p('#d03048', x - 4, y - 4, 9, 4); p('#ffd050', x - 4, y - 1, 9); p('#ffd050', x, y - 5); };
  const monster = (kind, pose, staff) => picture(kind + pose + staff, 44, 42, p => {
    const x = 20, s = pose === 'walk' ? 2 : 0, claw = pose === 'wind', hit = pose === 'swipe';
    if (kind === 'wolf') {
      p('#4a3a48', x - 14, 25, 7, 3); p('#4a3a48', x - 17, 21, 4, 5); p('#6a5464', x - 17, 20, 2, 3);      // the tail
      p('#4a3a48', x - 6 - s, 31, 5, 7); p('#4a3a48', x + 2 + s, 31, 5, 7); p('#6a5464', x - 6 - s, 38, 8, 2); p('#6a5464', x + 2 + s, 38, 8, 2); p('#3868a0', x - 7, 26, 14, 7); p('#5088c0', x - 7, 26, 14); p('#3868a0', x + 6, 33); p('#3868a0', x - 7, 33, 2);
      p('#4a3a48', x - 8, 13, 15, 14); p('#6a5464', x - 5, 15, 12, 10); p('#a89098', x + 1, 17, 6, 9); for (let i = 0; i < 4; i++) p('#6a5464', x - 9, 13 + i * 3, 2, 2);
      p('#4a3a48', x - 1, 5, 11, 10); p('#6a5464', x, 6, 9, 7); p('#4a3a48', x - 1, 1, 3, 5); p('#4a3a48', x + 5, 1, 3, 5); p('#c07888', x, 3, 1, 3); p('#6a5464', x + 8, 9, 7, 4); p('#a89098', x + 8, 12, 6, 2); p(INK, x + 14, 8, 2, 2); p('#ffe050', x + 5, 7, 2, 2); p('#ffffff', x + 9, 13); p('#ffffff', x + 12, 13);
      if (claw) { p('#6a5464', x + 3, 6, 4, 12); p('#6a5464', x + 1, 0, 6, 6); for (const i of [0, 2, 4]) p('#ffffff', x + 1 + i, -1, 1, 2); } else if (hit) { p('#6a5464', x + 6, 17, 10, 4); for (const i of [0, 2, 4]) p('#ffffff', x + 16, 16 + i, 3); } else { p('#6a5464', x + 4, 17, 4, 9); p('#6a5464', x + 6, 24, 5, 3); }
      if (staff) { cap(p, x + 3, 5); p('#d03048', x + 2, 15, 5, 2); }
    } else {
      const c = '#d8cca0', d = '#a8986c'; p(c, x - 5 - s, 28, 5, 12); p(c, x + 1 + s, 28, 5, 12); p(c, x - 6, 13, 12, 16); p(c, x - 4, 3, 10, 10); for (const [a, b, w] of [[-6, 16, 12], [-6, 20, 12], [-6, 24, 12], [-4, 6, 4], [-4, 11, 10], [-5 - s, 32, 5], [-5 - s, 36, 5], [1 + s, 33, 5], [1 + s, 37, 5]]) p(d, x + a, b, w);
      p(INK, x, 7, 6, 3); p('#60f090', x + 1, 8, 2); p('#60f090', x + 4, 8); p(c, x - 9 - s, 14, 3, 2); p(c, x - 12 - s, 15, 4); p(d, x - 14, 16, 3);
      const y = claw ? 6 : 16; p(c, x + 4, y, hit ? 13 : 9, 4); p(d, x + 7, y, 1, 4); p(d, x + 10, y, 1, 4); p('#8a7a50', x + (hit ? 17 : 13), y, 3, 4); if (staff) { cap(p, x + 1, 3); p('#d03048', x - 1, 13, 5, 2); }
    }
  });
  const heap = kind => picture('heap' + kind, 34, 16, p => { const [c, d] = kind === 'wolf' ? ['#4a3a48', '#6a5464'] : ['#a8986c', '#d8cca0']; for (let j = 0; j < 9; j++) p(j % 3 ? d : c, 17 - 5 - j, 6 + j, 10 + j * 2); if (kind === 'wolf') { p(c, 10, 3, 3, 4); p(c, 16, 3, 3, 4); p(INK, 11, 10, 3); p(INK, 17, 10, 3); } else { p(INK, 12, 9, 8, 2); p('#60f090', 14, 10); } });

  // ---- furniture, and what's in it ----
  const thing = (kind, hurt = 0) => picture(kind + hurt, 40, 40, p => {
    const w = '#8a5030', d = '#5c3020', l = '#b87848', x = 20;
    if (kind === 'pantry') { p(w, x - 11, 6, 22, 32); p(l, x - 12, 4, 24, 3); p(d, x, 8, 1, 28); p(d, x - 9, 9, 8); p(d, x + 2, 9, 7); p(d, x - 9, 34, 18); p('#ffd050', x - 3, 21, 1, 3); p('#ffd050', x + 3, 21, 1, 3); for (const i of [-7, 5]) { p('#e8e4f0', x + i, 12, 3, 3); p('#e8e4f0', x + i, 17, 3, 3); p('#90a860', x + i + 1, 10, 1, 9); } }      // garlic on a string says what's inside
    if (kind === 'dresser') { p(w, x - 13, 19, 26, 18); p(l, x - 14, 17, 28, 3); p(d, x - 11, 22, 22, 6); p(l, x - 10, 23, 20, 4); p(d, x - 11, 30, 22, 6); p(l, x - 10, 31, 20, 4); p('#ffd050', x - 1, 24, 2, 2); p('#ffd050', x - 1, 32, 2, 2); p('#ffd050', x - 7, 14, 3, 3); p('#f4f0e0', x - 6, 8, 1, 6); p('#ffd050', x + 5, 14, 3, 3); p('#f4f0e0', x + 6, 8, 1, 6); p('#ffa030', x - 6, 5, 1, 3); p('#ffa030', x + 6, 5, 1, 3); }
    if (kind === 'table') { p(l, x - 15, 22, 30, 3); p('#e8e4f0', x - 13, 22, 26, 5); p('#c0b8d0', x - 13, 27, 5, 2); p('#c0b8d0', x + 7, 27, 6, 2); p(w, x - 12, 26, 3, 12); p(w, x + 9, 26, 3, 12); p('#a8b0c8', x - 8, 20, 16, 2); p('#c8d0e8', x - 6, 14, 12, 6); p('#e8f0ff', x - 4, 13, 7, 2); p('#c8d0e8', x - 1, 11, 2, 2); }      // the dinner's under a silver cover
    if (kind === 'garlic') { p('#f0ecf8', x - 4, 31, 9, 6); p('#f0ecf8', x - 2, 29, 5, 2); p('#c0b0d0', x - 1, 31, 1, 6); p('#c0b0d0', x + 2, 31, 1, 6); p('#90a860', x, 26, 1, 3); }
    if (kind === 'candle') { p('#ffd050', x - 4, 35, 9, 2); p('#f4f0e0', x - 1, 27, 3, 8); p('#ffa030', x - 1, 22, 3, 4); p('#ffe890', x, 21, 1, 4); }
    if (kind === 'chicken') { p('#a8b0c8', x - 8, 36, 17, 2); p('#c87830', x - 6, 29, 11, 7); p('#e8a050', x - 4, 28, 7, 3); p('#c87830', x + 4, 31, 4, 3); p('#fff4e0', x + 8, 30, 2, 2); p('#fff4e0', x + 8, 33, 2, 2); }
    for (let i = 0; i < hurt; i++) { const a = x - 8 + i * 5, b = 24 + i * 7 % 9; p(INK, a, b, 1, 4); p(INK, a + 1, b + 3, 1, 3); p(INK, a + 2, b + 5, 2); }
  });

  // ---- the throne room, for the last fight, see ending.js. FLOOR is where everyone stands ----
  function hall() {
    if (kept.hall) return kept.hall;
    const w = 256, h = 224, y = CastleVacancy.FLOOR, c = makeCanvas(w, h), g = c.getContext('2d'), p = (color, a, b, n, m) => r(g, color, a, b, n, m);
    p('#241c40', 0, 0, w, h); for (let j = 0; j < 18; j++) for (let x = -(j % 2) * 12; x < w; x += 24) { p('#30264e', x + 1, 20 + j * 10, 22, 1); p('#1a1430', x, 20 + j * 10, 1, 10); p('#1a1430', x, 29 + j * 10, 24, 1); if ((x * 5 + j * 17) % 9 === 0) p('#2c2348', x + 1, 21 + j * 10, 22, 8); }
    for (const x of [22, 196]) {                             // tall windows, and the moon in one of them
      for (let j = 0; j < 14; j++) { const k = Math.round(Math.sqrt(196 - (13 - j) ** 2)) + 5; p(INK, x + 19 - k, 36 + j, k * 2, 1); } p(INK, x, 48, 38, 88); p('#1a2858', x + 2, 50, 34, 84); p('#24387a', x + 2, 100, 34, 34); for (let j = 0; j < 12; j++) { const k = Math.round(Math.sqrt(144 - (12 - j) ** 2)) + 4; p('#1a2858', x + 19 - k, 38 + j, k * 2, 1); }
      for (let i = 0; i < 9; i++) p('#c8d4ff', x + 4 + i * 13 % 30, 44 + i * 23 % 80, 1, 1); if (x < 100) for (let j = -11; j <= 11; j++) { const k = Math.round(Math.sqrt(121 - j * j)); p('#f4f0d0', x + 19 - k, 68 + j, k * 2, 1); } p(INK, x + 18, 36, 2, 100); p(INK, x, 88, 38, 2);
      for (let i = 0; i < 9; i++) { const long = 104 - i * 6; for (const k of [x - 6 + i, x + 43 - i]) p(i % 3 ? '#b02840' : '#8a2038', k, 34, 1, long); } p('#c89838', x - 9, 32, 56, 3);
    }
    p(INK, 80, 122, 96, 5); p('#8a5a30', 81, 122, 94, 3); p('#120c20', 84, 74, 88, 48); for (let i = 0; i < 5; i++) p('#120c20', 84 + i * 3, 73 - i, 88 - i * 6, 1);      // a balcony, for whoever got up to watch
    p(INK, 220, y - 62, 34, 62); p('#7a2038', 222, y - 60, 30, 60); p('#b02840', 225, y - 56, 24, 34); p('#c89838', 220, y - 64, 5, 64); p('#c89838', 250, y - 64, 5, 64); p('#e8c060', 219, y - 68, 7, 5); p('#e8c060', 249, y - 68, 7, 5); p('#c89838', 222, y - 24, 30, 4); p('#d84058', 224, y - 28, 26, 5);      // the throne
    p('#0c0a1c', 0, y, w, h - y); p('#6a5880', 0, y, w, 2); p('#4a3c60', 0, y + 2, w, 3); p('#8a2038', 0, y, 220, 4); p('#c89838', 0, y + 3, 220, 1); for (let x = 0; x < w; x += 20) p('#2c2440', x, y + 5, 1, 6);
    return kept.hall = c;
  }
  function rail(g) { for (let x = 84; x < 172; x += 8) { r(g, '#c89838', x + 2, 106, 3, 16); r(g, '#8a6020', x + 4, 106, 1, 16); } r(g, '#e8c060', 80, 103, 96, 3); r(g, '#8a6020', 80, 106, 96, 1); }

  // ---- the castle, painted once ----
  function castle() {
    if (kept.castle) return kept.castle;
    const c = makeCanvas(W, H), g = c.getContext('2d'), p = (color, x, y, w, h) => r(g, color, x, y, w, h), WALLS = [['#2c2440', '#362c4e', '#241c36'], ['#3c2438', '#4a2c44', '#30192c'], ['#1f2c48', '#283858', '#17213a']];
    p('#0c0a1c', 0, 0, W, H);
    for (let f = 0; f < 3; f++) {
      const y = level(f), top = y - RISE + 8, [a, b, d] = WALLS[f]; p(a, 0, top, W, RISE - 8);
      for (let j = 0; j < 8; j++) for (let x = -(j % 2) * 12; x < W; x += 24) { p(b, x + 1, top + j * 10, 22, 1); p(d, x, top + j * 10, 1, 10); p(d, x, top + j * 10 + 9, 24, 1); if ((x * 7 + j * 31 + f * 13) % 11 === 0) p(b, x + 1, top + j * 10 + 1, 22, 8); }
      p(d, 0, y - 13, W, 2); p('#1a1428', 0, y - 11, W, 11); for (let x = 0; x < W; x += 16) p('#2a2140', x + 1, y - 10, 14, 8);      // panels along the bottom
      for (let x = 32; x < W; x += 128) {                    // tall windows with red curtains, and the moon in one of them
        const wy = top + 10; p(INK, x - 1, wy - 1, 28, 45); p('#18244c', x, wy, 26, 43); p('#243868', x, wy + 24, 26, 19); for (let i = 0; i < 6; i++) p('#c8d4ff', x + (i * 11 + x) % 25, wy + (i * 17 + f * 5) % 34, 1, 1);
        if (f === 2 && x === 416) { p('#f4f0d0', x + 7, wy + 6, 13, 13); p('#f4f0d0', x + 9, wy + 4, 9, 17); p('#d8d0a8', x + 10, wy + 9, 3, 3); p('#d8d0a8', x + 15, wy + 14, 2, 2); }
        p(INK, x + 12, wy, 2, 43); p(INK, x, wy + 20, 26, 2);
        for (let i = 0; i < 7; i++) { const h = 45 - i * 3; p(i % 2 ? '#8a2038' : '#b02840', x - 3 + i, wy - 3, 1, h); p(i % 2 ? '#8a2038' : '#b02840', x + 28 - i, wy - 3, 1, h); } p('#c89838', x - 5, wy - 4, 36, 2);
      }
      for (let x = 100; x < W; x += 128) {                   // someone's portrait, or a torch
        const wy = top + 16; if ((x >> 7) % 2) { p('#8a5a30', x, wy, 20, 25); p('#c89838', x, wy, 20, 1); p('#c89838', x, wy, 1, 25); p('#201830', x + 2, wy + 2, 16, 21); p('#c0c4d8', x + 7, wy + 6, 6, 8); p('#1c1830', x + 6, wy + 4, 8, 3); p('#d82840', x + 8, wy + 9, 1, 1); p('#d82840', x + 11, wy + 9, 1, 1); p('#5a3078', x + 4, wy + 15, 12, 8); p('#ffffff', x + 9, wy + 15, 2, 3); }
        else { p('#c89838', x + 8, wy + 14, 4, 12); p('#6a4a20', x + 6, wy + 12, 8, 3); }
      }
      p('#0c0a1c', 0, y, W, 8); p('#6a5880', 0, y, W, 2); p('#4a3c60', 0, y + 2, W, 3); for (let x = 0; x < W; x += 20) p('#2c2440', x, y + 2, 1, 5);
    }
    for (const s of STAIRS) {                                // built out of blocks, like all the best stairs
      const d = Math.sign(s.x1 - s.x0), y = level(s.f), n = 11, w = RISE / n; for (let i = 0; i < n; i++) { const x = s.x0 + d * i * w - (d < 0 ? w : 0), t = y - (i + 1) * w; p(INK, x - 1, t - 1, w + 2, 13); p('#a890b8', x, t, w, 2); p('#6a5880', x, t + 2, w, 5); p('#4a3c60', x, t + 7, w, 4); }
    }
    const y = level(0); p(INK, 4, y - 54, 40, 54); p('#7a4828', 6, y - 52, 36, 52); for (let i = 0; i < 4; i++) p('#5c3020', 6 + i * 9, y - 52, 1, 52); p('#8a8498', 6, y - 42, 36, 3); p('#8a8498', 6, y - 14, 36, 3); p('#ffd050', 36, y - 28, 3, 4);      // the front door
    const by = level(2); for (const [i, c2] of [[0, '#ff8ab0'], [1, '#28a070'], [2, '#ffc040']]) { const x = BED + 4 + i * 23; p(INK, x - 1, by - 27, 21, 27); p('#7a4828', x, by - 26, 3, 26); p('#7a4828', x + 16, by - 17, 3, 17); p('#e8e4f0', x + 3, by - 15, 14, 9); p('#ffffff', x + 3, by - 19, 7, 5); p(c2, x + 9, by - 16, 8, 9); }
    p(INK, BED + 6, by - 62, 60, 13); p('#ffd050', BED + 7, by - 61, 58, 11); Font.draw(g, 'BEDROOMS', BED + 36, by - 58, INK, 1, 0.5);
    p(INK, 54, y - 62, 50, 13); p('#ffd050', 55, y - 61, 48, 11); Font.draw(g, 'VACANCY', 79, y - 58, INK, 1, 0.5);
    return kept.castle = c;
  }
  function flame(g, x, y, time) { const k = Math.floor(time * 9 + x) % 3; r(g, '#e85828', x - 3, y - 5 - k, 7, 8 + k); r(g, '#ffb030', x - 2, y - 3 - k, 5, 6 + k); r(g, '#fff0a0', x, y - 1, 2, 3); }
  const torches = []; for (let f = 0; f < 3; f++) for (let x = 100; x < W; x += 128) if (!((x >> 7) % 2)) torches.push([x + 10, level(f) - RISE + 34]);
  function door(g, d, time) {
    const y = level(d.f), t = y - RISE + 8, late = d.shut > 0 && d.shut < 2 && time % 0.2 < 0.1 ? 1 : 0;
    r(g, INK, d.x - 7, t, 14, RISE - 62); r(g, '#4a3c60', d.x - 6, t, 12, RISE - 63); r(g, '#6a5880', d.x - 6, t, 2, RISE - 63); r(g, '#8a78a0', d.x - 7, y - 55, 14, 3);
    if (d.shut) { r(g, INK, d.x - 5 + late, y - 52, 10, 52); r(g, '#9a5c34', d.x - 4 + late, y - 51, 8, 51); r(g, '#c08050', d.x - 4 + late, y - 51, 2, 51); for (const k of [44, 26, 8]) r(g, '#c8c4d8', d.x - 4 + late, y - k, 8, 3); }
    else { r(g, INK, d.x + 4, y - 52, 5, 52); r(g, '#6a3c20', d.x + 5, y - 51, 3, 51); }
  }
  return { r, INK, put, count, bat, guest, GUESTS, balloon, face, monster, heap, thing, castle, hall, rail, flame, torches, door };
})();
