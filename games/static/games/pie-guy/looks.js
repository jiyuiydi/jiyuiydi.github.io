'use strict';
// What everything in the cemetery looks like. The ghouls, stones, and lanterns are from the first Ghost and Pumpkins, and PIE-GUY is new.
//   PieGuy.sprite(name, small)         a 16 x 16 picture, or 12 x 12 if small
//   PieGuy.SMALL                       pie, dish, and burning take a size too: 1, or this to go with the small pictures
//   PieGuy.pie(g, x, y, look)          PIE-GUY around that point. look: { dir, lift, out, hop, whole }   dir: see Dir. whole: how much of the slice is there, 0 to 1. lift: how high the slice has bounced. out: how far out it is, in pixels
//   PieGuy.dish(g, x, y)               what's left of him: the empty dish, and a few crumbs in it
//   PieGuy.burning(g, x, y, time, k)   on fire. k: 1, down to 0 as it goes out
//   PieGuy.DIM                         how much darker everything that never moves is, so that whoever moves stands out. 0: not at all, 1: black. only this number needs to change
PieGuy.DIM = 0.65; PieGuy.SMALL = 0.75;
(() => {
  const COLORS = { o: '#f08020', O: '#b85010', y: '#ffd840', g: '#4caf3a', G: '#2a6a2a', w: '#f4f4ff', W: '#b4bcd8', s: '#8c92a4', S: '#555b6e', k: '#120e1a', r: '#e03038', b: '#7a4a28', B: '#4a2a16' };
  const PUMPKIN = '.......gg......./......gG......../...oooogGooo..../..oooooooooooo../.oooOooooooOooo./.ooOooooooooOoo./ooOwwkooookwwOoo/ooOwwkooookwwOoo/ooOooooooooooOoo/ooOookooookooOoo/ooOoookkkkoooOoo/.ooOooooooooOoo./.oooOooooooOooo./..oooooooooooo../...bb......bb.../..bbb......bbb..';
  const LANTERN = '................/.......bb......./.......b......../....ooobbooo..../..oooooooooooo../.oOoooooooooOoo./.oOoyyooooyyOoo./oOoyyyyooyyyyoOo/oOoooooyyoooooOo/oOooooooooooooOo/oOyoyoyyyyoyoyOo/oOoyyyyyyyyyyoOo/.oOoyoyyyyoyoOo./.ooOooooooooOoo./..oooooooooooo../................';
  const PICTURES = {
    ghost: ['................/.....wwwwww...../...wwwwwwwwww.../..wwwwwwwwwwww../..wwwwwwwwwwww../.wwwkkwwwwkkwww./.wwwkkwwwwkkwww./.wwwwwwwwwwwwww./.wwwwwwkkwwwwww./.wwwwwwkkwwwwwW./.wwwwwwwwwwwwwW./.wwwwwwwwwwwwWW./.wwwwwwwwwwwwWW./.wwWwwwWWwwwWWW./.wW.WwW..WwW.WW./................', { W: '#8fe8ff' }],
    zombie: ['................/.....gggggg...../....gggggggg..../....gkkggrkg..../....gggggggg..../....gGkGkGgg..../.....gggggg...../....bbbbbbbb..../ggggbbbbbbbb..../g.ggbbBbbbbbgg../....bbbbBbbb.g../....bbbbbbbb..../....SSS..SSS..../....SS....SS..../....SS....SS..../...GGG...GGG....', { g: '#9ad65a', G: '#4c8a3a', b: '#6a4a8a', B: '#3c2e58' }],
    mummy: ['................/.....wwwwww...../....wWwwwwWw..../....wwWWwwww..../....Wykwwkyw..../....wwwWWwww..../.....wWwwww...../wwWwwwwwWwwwwWww/WwwwwwWwwwwwwwwW/....wwwwWwww..../....wWwwwwww.W../....wwwWwwwW..W./....wwww.wwW..../....wWw..wWw..../....www..www..../...wwww..wwww...', { w: '#e6dcc0', W: '#a89a78', y: '#ffd840', k: '#1a1424' }],
    stone: ['................/....WWWWWWWW..../...WssssssssS.../..WssssssssssS../..WsssssSssssS../..WsssssSssssS../..WsssSSSSSssS../..WsssssSssssS../..WsssssSssssS../..WsssssSssssS../..WssssssssssS../..WssssssssssS../..WssssssssssS../.GgWssssssssSgG./GgggSSSSSSSSgggG/.GgGgGggGgGggGg.'], cross: ['......WssS....../......WssS....../......WssS....../..WWWWWssSSSSS../..WssssssssssS../..WssssssssssS../..SSSSWssSSSSS../......WssS....../......WssS....../......WssS....../......WssS....../......WssS....../......WssS....../....GgWssSgG..../...GggSSSSggG.../....GgGggGgG....'], tree: ['...b......b...../...b..b...b..b../....b.b..b..b.../.b..b.bb.b.b..../..b..bbbbbb...b./...b..bBbb...b../....bbbBbbbbb.../......bBbb....../......bBbb....../......bBbb....../......bBbb....../......bBbb....../.....bbBbbb...../.....bbBbbb...../....bbbBbbbb..../...bb.bb..bbb...'],
    coffin: ['................/.....BBBBBB...../....BbbbbbbB..../...BbbbbbbbbB.../..BbbbbyybbbbB../..BbbyyyyyybbB../..BbbbbyybbbbB../...BbbbyybbbB.../...BbbbyybbbB.../...BbbbbbbbbB.../....BbbbbbbB..../....BbbbbbbB..../....BbbbbbbB..../.....BbbbbB...../.....BBBBBB...../................', { b: '#8a5a30', B: '#5a3418', y: '#d8b040' }],
    candle: ['................/................/................/.......y......../......yoy......./......yoy......./.......k......../......wwW......./......wwW......./......wwW......./......wwW......./.....SsssS....../................/................/................/................'],
    lit: [LANTERN], unlit: [LANTERN, { y: '#2a1408', o: '#a85a1c', O: '#7a3a10' }],
    pumpkin: [PUMPKIN, { w: '#f08020', k: '#f08020' }],              // with the face healed over
  };
  // The same, drawn again to fit a square of 12. The colors are the big ones'
  const LITTLE = {
    ghost: '............/....wwww..../..wwwwwwww../.wwwwwwwwww./.wwkkwwkkww./.wwkkwwkkww./.wwwwwwwwww./.wwwwkkwwwW./.wwwwwwwwwW./.wwwwwwwwWW./.wwWwWwWwWW./.wW.wW.wW.W.',
    zombie: '...gggggg.../...gkggrg.../...gggggg.../...gkGkGg.../....gggg..../..bbbbbbbb../gggbbbbbbggg/...bbBBbb.../...bbbbbb.../...SS..SS.../...SS..SS.../..GGG..GGG..',
    mummy: '...wwwwww.../...wWWwww.../...ykwwky.../...wwWWww.../....wwww..../..wWwwwWww../wwwwwWwwwwww/W..wwwwWw..W/...wWwwww.../...ww..wW.../...wW..ww.../..www..www..',
    stone: '............/..WWWWWWWW../.WssssssssS./.WsssSSsssS./.WssSSSSssS./.WsssSSsssS./.WsssSSsssS./.WssssssssS./.WssssssssS./.WssssssssS./GgSSSSSSSSgG/.GgGggGgGgG.',
    cross: '....WssS..../....WssS..../.WWWWssSSSS./.WssssssssS./.SSSWssSSSS./....WssS..../....WssS..../....WssS..../....WssS..../....WssS..../..GgWssSgG../..gGggGgGg..',
    tree: '..b...b...b./b..b..b..b../.b.bb.b.b..b/..bbbbbbb.b./....bbBbbb../.....bBbb.../.....bBb..../.....bBb..../.....bBb..../....bbBb..../....bbBbb.../...bb.bbbb..',
    coffin: '............/....BBBB..../...BbbbbB.../..BbbbbbbB../.BbbbyybbbB./.BbbyyyybbB./..BbbyybbB../..BbbyybbB../...BbbbbB.../...BbbbbB.../...BbbbbB.../...BBBBBB...',
    candle: '............/............/.....y....../....yoy...../.....y....../.....k....../....wwW...../....wwW...../....wwW...../...SsssS..../............/............',
    lit: '......b...../.....bb...../...oobboo.../.ooooooooOo./.oyyooooyyo./oOyyyooyyyOo/oOooooooooOo/oOyoyyyyoyOo/oOyyyyyyyyOo/.oOyoyyoyOo./..oooooooo../............',
    pumpkin: '......gg..../.....gG...../...oogGoo.../.oooooooooo./.ooOooooOoo./ooOooooooOoo/ooOooooooOoo/ooOooooooOoo/.ooOooooOoo./..oooooooo../...bb..bb.../..bbb..bbb..',
  };
  LITTLE.unlit = LITTLE.lit;
  const made = {};
  PieGuy.sprite = (name, small) => {
    const key = name + (small ? ' small' : ''); if (made[key]) return made[key];
    const [big, other] = PICTURES[name], rows = small ? LITTLE[name] : big, size = small ? 12 : 16, c = makeCanvas(size, size), g = c.getContext('2d'), colors = { ...COLORS, ...other };
    rows.split('/').forEach((row, j) => [...row].forEach((ch, i) => { if (colors[ch]) { g.fillStyle = colors[ch]; g.fillRect(i, j, 1, 1); } }));
    return (made[key] = c);
  };

  // The pie is seen from a little above, in its dish: 17 wide and 14 high. Every picture of it is made once
  const CUT = 0.66, pies = {};
  function piece(part, dir, size, some = 8) {              // some: how many of every 8 dots are there
    const key = [part, dir, size, some].join(' '), RX = 7 * size, RY = 5.6 * size; if (pies[key]) return pies[key];
    const c = makeCanvas(21, 21), g = c.getContext('2d'), dot = (color, x, y) => { g.fillStyle = color; g.fillRect(10 + x, 10 + y, 1, 1); };
    const cut = (x, y) => { const u = x / RX, v = y / RY; return Math.abs(Math.atan2(v * Dir.dx[dir] - u * Dir.dy[dir], u * Dir.dx[dir] + v * Dir.dy[dir])) < CUT; };
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
      const far = Math.hypot(x / RX, y / RY), dish = Math.hypot(x / (RX + 1.5), y / (RY + 1.4));
      if (part === 'dish') { if (Math.hypot(x / (RX + 0.8), (y - 2 * size) / (RY + 1)) <= 1) dot('#6c7484', x, y); if (dish <= 1) dot(far > 1 ? ((x + y) & 1 ? '#f2f6fc' : '#aeb8c8') : '#3c4350', x, y); }
      else if (far <= 1 && cut(x, y) === (part === 'slice') && (x * 3 + y * 5 & 7) < some) dot(far > 0.76 ? ((x * 3 + y * 5) & 3 ? '#f0c070' : '#c88838') : (x * 5 + y * 7) % 11 ? '#f07818' : '#ffa040', x, y);
    }
    return (pies[key] = c);
  }
  PieGuy.pie = (g, x, y, { dir, lift = 0, out = 0, hop = 0, whole = 1, size = 1 }) => {
    x = Math.round(x) - 10; y = Math.round(y) - 10;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 10 - Math.round(6 * size), y + 10 + Math.round(7 * size), Math.round(13 * size), 2);
    y -= Math.round(hop); g.drawImage(piece('dish', dir, size), x, y); g.drawImage(piece('rest', dir, size), x, y);
    const sx = x + Math.round(Dir.dx[dir] * out), sy = y + Math.round(Dir.dy[dir] * out) - Math.round(lift);
    g.fillStyle = '#ffa040'; for (let k = Math.round(8 * size); k < out + 2; k += 4) g.fillRect(x + 10 + Dir.dx[dir] * k, y + 10 + Dir.dy[dir] * k, 2, 2);      // drips of filling
    g.drawImage(piece('slice', dir, size, Math.ceil(whole * 8)), sx, sy);
    if (whole < 1) for (let i = 0; i < 6; i++) { const far = (1 - whole) * 9 + 1, turn = i * 1.05 + whole * 5; g.fillStyle = i % 2 ? '#f07818' : '#f0c070'; g.fillRect(sx + 10 + Math.round(Dir.dx[dir] * 5 + Math.cos(turn) * far), sy + 10 + Math.round(Dir.dy[dir] * 4 + Math.sin(turn) * far), 2, 2); }      // crumbs, coming together
  };
  PieGuy.dish = (g, x, y, size = 1) => {
    x = Math.round(x); y = Math.round(y); g.drawImage(piece('dish', 0, size), x - 10, y - 10);
    for (const [a, b, color] of [[-4, 1, '#f0c070'], [-1, -2, '#f07818'], [2, 2, '#c88838'], [4, -1, '#f0c070']]) { g.fillStyle = color; g.fillRect(x + Math.round(a * size), y + Math.round(b * size), a === -1 ? 2 : 1, 1); }
  };
  PieGuy.burning = (g, x, y, time, k, size = 1) => {
    x = Math.round(x); y = Math.round(y); const tall = (4 + 7 * k) * size, wide = Math.round(7 * size);
    for (let i = -wide; i <= wide; i++) { const h = Math.round((tall + Math.sin(time * 17 + i * 2.1) * 3 + Math.sin(time * 11 + i) * 2) * (1 - Math.abs(i) / (wide + 4))); g.fillStyle = '#e03038'; g.fillRect(x + i, y - 5 - h, 1, h + 8); g.fillStyle = '#ff9a30'; g.fillRect(x + i, y - 4 - (h * 0.65 | 0), 1, h + 4); if (Math.abs(i) < wide - 2) { g.fillStyle = '#ffe860'; g.fillRect(x + i, y - 3 - (h * 0.35 | 0), 1, 6); } }
    if (size === 1) g.drawImage(PieGuy.sprite('pumpkin'), x - 8, y - 7); else g.drawImage(PieGuy.sprite('pumpkin', true), x - 6, y - 5);
    g.fillStyle = '#ffd840'; for (let i = 0; i < 4; i++) { const u = (time * 2 + i * 0.29) % 1; g.fillRect(x + Math.round(Math.sin(i * 5 + time * 3) * 8 * size), y - Math.round(u * 18 * size), 1, 1); }
  };
})();
