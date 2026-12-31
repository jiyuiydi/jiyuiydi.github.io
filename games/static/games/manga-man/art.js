'use strict';
// Manga Boy, as much of it as the arcade needs. The game itself is in the parts, and loads when it's played (see cabinet.js). Its id is still manga-man, from its first name, so saved progress and scores carry on.
const Manga = { INK: '#101018', PAPER: '#f4f1e4', RED: '#e0483c' };
Games['manga-man'] = {
  title: 'MANGA BOY', real: 'Mega Man 2', buttons: { fire: 'SHOOT', action: 'JUMP' },
  felt: {}, reached: {},                             // felt: emotions gained, which are saved. reached: the checkpoint in each level, kept until the page is closed
  genre: 'PLATFORMER',      // the second one, in 1988 and 1989, was the big one. then a new one every year, until too many. it came back in 2008 and in 2018
  popularity: [[1986, 0.3], [1987, 1.5], [1989, 7], [1991, 6], [1993, 5], [1997, 3], [2005, 1.5], [2008, 3], [2012, 1.5], [2018, 3], [2030, 2]],
  parts: ['stage.js', 'anger.js', 'anger-map.js', 'fear.js', 'fear-map.js', 'joy.js', 'joy-map.js', 'sadness.js', 'sadness-map.js', 'manga-man.js'], space: Manga,
};
Scores.register('manga-man', { title: 'MANGA BOY', unit: 'POINTS', color: '#e0483c', top: 11600, step: 100 });

// The hero is a blank page: ink hair, no face, no color. Each emotion colors a different part of him. felt.anger gives him a frown and a red suit, felt.fear wide eyes, and violet gloves and boots, felt.joy a smile and a yellow scarf, and felt.sadness blue in his hair.
Manga.Hero = (() => {
  const { INK, PAPER, RED } = Manga, VIOLET = '#8a6ad0';
  const cache = {};
  function art(pose, felt) {
    const key = pose + (felt.anger ? 'a' : '') + (felt.fear ? 'f' : '') + (felt.joy ? 'j' : '') + (felt.sadness ? 's' : '');
    if (cache[key]) return cache[key];
    const c = makeCanvas(24, 24), g = c.getContext('2d'), r = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x + 4, y + 2, w, h); };
    const suit = felt.anger ? RED : '#fff', shooting = pose.endsWith('!'), step = pose.replace('!', '');
    r('#fff', 5, 4, 8, 6);                                            // the empty face
    r(suit, 5, 10, 7, 5);
    if (step === 'jump') { r(suit, 3, 14, 4, 3); r(suit, 10, 14, 3, 5); if (felt.fear) { r(VIOLET, 3, 14, 2, 3); r(VIOLET, 10, 17, 3, 2); } } else {
      const [a, b] = { stand: [0, 0], run0: [2, -2], run1: [1, 0], run2: [-2, 2], run3: [0, 1] }[step];
      r(suit, 5 + a, 15, 3, 5); r(suit, 9 + b, 15, 3, 5); if (felt.fear) { r(VIOLET, 5 + a, 18, 3, 2); r(VIOLET, 9 + b, 18, 3, 2); }
    }
    if (shooting) { r(suit, 11, 9, 5, 4); r(felt.fear ? VIOLET : '#fff', 16, 9, 2, 4); } else { r(suit, 3, 11, 2, 4); if (felt.fear) r(VIOLET, 3, 13, 2, 2); }
    const out = outlined(c, INK), o = out.getContext('2d'), k = (x, y, w, h) => { o.fillStyle = INK; o.fillRect(x + 4, y + 2, w, h); };
    k(4, 1, 9, 4); k(2, 2, 3, 2); k(0, 4, 5, 2); k(3, 6, 3, 2); k(6, 0, 3, 1); k(11, 0, 2, 1); k(5, 13, 7, 1);
    if (felt.anger && !felt.fear) { k(7, 6, 2, 1); k(9, 7, 1, 1); k(12, 6, 1, 1); k(8, 8, 1, 1); k(11, 7, 1, 2); }
    if (felt.fear) { k(7, 6, 2, 3); k(11, 6, 2, 3); o.fillStyle = '#fff'; o.fillRect(12, 9, 1, 1); o.fillRect(16, 9, 1, 1); if (felt.anger) { k(6, 5, 3, 1); k(11, 5, 2, 1); } }
    if (felt.joy) {
      const up = step === 'jump' ? 4 : step === 'stand' ? 0 : 1 + step.charCodeAt(3) % 2, y = (a, b, w, h) => { k(a - 1, b - 1, w + 2, h + 2); }, c = (a, b, w, h) => { o.fillStyle = '#f6cf4a'; o.fillRect(a + 4, b + 2, w, h); };
      y(0, 10 - up, 4, 2); c(0, 10 - up, 4, 2); c(4, 10, 8, 2); c(3, 10 - (up >> 1), 2, 2);
      if (!felt.anger && !felt.fear) { k(8, 6, 1, 1); k(11, 6, 1, 1); k(7, 7, 1, 1); k(8, 8, 4, 1); } else k(9, 9, 2, 1);
    }
    if (felt.sadness) { const b = (x, y, w, h, c = '#4a7ae0') => { o.fillStyle = c; o.fillRect(x + 4, y + 2, w, h); }; b(5, 2, 6, 1); b(3, 3, 3, 1); b(1, 5, 2, 1); b(7, 1, 2, 1, '#a9c4ea'); }
    return cache[key] = out;
  }
  // x, y: the middle of his feet
  return { draw(g, x, y, face, pose, felt, k = 1) {
    const c = art(pose, felt);
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(face * k, k); g.drawImage(c, -13, -22); g.restore();
  } };
})();

// What is painted on his cabinet: a page of his own manga, with Anger looming over him.
Games['manga-man'].art = (() => {
  const { INK, PAPER, RED, Hero } = Manga;
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function dots(g, x, y, w, h, color, gap = 4) {     // printed shading, thinning out toward the top
    g.fillStyle = color;
    for (let j = 0; j < h; j += gap) for (let i = j / gap % 2 * (gap >> 1); i < w; i += gap) { const s = j > h * 0.6 ? 2 : 1; g.fillRect(x + i, y + j, s, s); }
  }
  function rays(g, cx, cy, x, y, w, h, color, n) {   // speed lines, wide at the edge and gone before the middle
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + (i % 3) * 0.06, long = Math.hypot(w, h), from = Math.min(w, h) * (0.55 + (i % 4) * 0.09);
      for (let d = from; d < long; d++) { const s = d > from * 1.7 ? 2 : 1; g.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), s, s); }
    }
    g.restore();
  }
  function rage(g, x, y, k = 1) {                     // Anger's face, 12 x 11 at size 1, from its top left
    const b = (c, i, j, w, h) => r(g, c, x + i * k, y + j * k, w * k, h * k);
    b(INK, 0, 0, 2, 2); b(INK, 1, 1, 3, 2); b(INK, 3, 2, 2, 2); b(INK, 10, 0, 2, 2); b(INK, 8, 1, 3, 2); b(INK, 7, 2, 2, 2);
    b('#fff', 1, 3, 3, 2); b('#fff', 8, 3, 3, 2); b(INK, 3, 4, 1, 1); b(INK, 8, 4, 1, 1);
    b(INK, 1, 7, 10, 4); b('#fff', 2, 8, 8, 2); for (let i = 3; i < 10; i += 2) b(INK, i, 8, 1, 2);
  }
  return {
    trim: '#101018', dark: '#b8322a',
    side(p, w, h) {
      r(p, PAPER, 0, 0, w, h);
      rays(p, 16, 42, 0, 27, w, 30, '#c9c2ae', 18);
      r(p, RED, 0, 0, w, 27);
      for (let i = 0; i < w; i += 4) { r(p, RED, i, 27, 3, 2); r(p, RED, i + 1, 29, 1, 2); }      // the red drips down onto the page
      dots(p, 0, 1, w, 10, '#b8322a');
      rage(p, 14, 13);
      dots(p, 0, h - 9, w, 9, '#f0a59a', 3);
      Hero.draw(p, 17, h - 2, -1, 'stand!', {});
      r(p, INK, 0, h - 2, w, 2);
    },
    front(p, w, h) {
      r(p, RED, 0, 0, w, h); rays(p, w / 2, 11, 0, 0, w, h, '#ffb4a8', 14);
      r(p, INK, 3, 5, 10, 13); r(p, '#4a4668', 4, 6, 8, 11); r(p, '#ffcf5a', 6, 8, 1, 3); r(p, '#ffcf5a', 9, 8, 1, 3); r(p, INK, 5, 13, 6, 2);
      r(p, INK, 0, h - 2, w, 2);
    },
    sign(p, w, h) { r(p, '#fffbe8', 0, 0, w, h); r(p, RED, 0, 0, w, 1); r(p, RED, 0, h - 1, w, 1); 
      r(p, INK, 5, 1, 8, 4); r(p, INK, 3, 2, 3, 2); r(p, INK, 1, 3, 3, 2); r(p, INK, 4, 4, 3, 4); r(p, INK, 7, 5, 7, 5); r(p, '#fff', 7, 4, 6, 5);   // his hair, and the face with nothing on it
    },
    screen(p, w, h, n) {                              // the select screen, very small
      r(p, PAPER, 2, 3, 12, 14);
      for (let i = 0; i < 9; i++) r(p, i === 4 ? '#7fb4e0' : i === 0 ? n ? '#ffb400' : RED : i === 8 ? '#8a6ad0' : '#8d8a82', 3 + i % 3 * 4, 4 + (i / 3 | 0) * 4, 3, 3);
    },
    closeup: {
      edge: RED, ink: INK,
      sign(g, x, y, w, h) {
        r(g, '#fffbe8', x, y, w, h); dots(g, x, y, w, h, '#f7c4ba');
        r(g, RED, x, y, 48, h); r(g, RED, x + w - 48, y, 48, h);
        for (let j = 0; j < h; j++) { const z = Math.abs(j % 8 - 4); r(g, RED, x + 48, y + j, z, 1); r(g, RED, x + w - 48 - z, y + j, z, 1); }
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        Hero.draw(g, x + 24, y + 22, 1, 'stand!', {}); rage(g, x + w - 30, y + 6);
        g.restore();
        Font.draw(g, 'MANGA BOY', x + w / 2 + 2, y + 8, '#f0a59a', 2, 0.5); Font.draw(g, 'MANGA BOY', x + w / 2, y + 6, INK, 2, 0.5);
      },
      bezel(g, x, y, w, h) { r(g, INK, x, y, w, h); dots(g, x + 1, y + 1, w - 2, h - 2, '#7a2a28'); },
      panel(g, x, y, w, h) {
        r(g, PAPER, x, y, w, h);
        rays(g, x + w * 0.42, y + 55, x, y, w, h, '#d8d1bd', 60);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        for (let j = 0; j < h; j++) r(g, RED, x + w - 128 - Math.round(j * 0.35) + (j >> 2 & 1) * 2, y + j, w, 1);
        dots(g, x, y, 116, Math.min(h, 140), '#f0a59a', 6);
        g.restore();
        r(g, INK, x, y, w, 2);
      },
    },
  };
})();
