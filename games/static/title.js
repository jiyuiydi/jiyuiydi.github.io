'use strict';
// What comes before the game: the title, and for a new game, whose story to play. It's all on one screen or another, from every age of video games: see
// SCREENS. Each is there for a few seconds, and the words stay where they are.
//   Title.open()
// Its pages:
//   title     continue the saved game, if there is one, or start a new one. or the settings (settings.js)
//   stories   whose experience shall we play? each of Stories (story.js) is someone's
//   look      the colors of their skin, shirt, and pants. they start as they are in the story
//   sure      only if that story has been started: go on with it, or erase it and begin again. nothing is erased before this
const Title = (() => {
  const W = 208, H = 160, SETW = 236, SETH = 214, ABOVE = 29, EACH = 3;     // the picture, the most room anything around it needs, how much of that is above it, and seconds per screen
  const LIGHT = '#f4f1e4', GOLD = '#ffcf5a', GRAY = '#8a86a8', CYAN = '#5ff0e0', PINK = '#ff5fa2';
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const screen = makeCanvas(W, H), snow = makeCanvas(180, 110), SHADE = 'rgba(12,11,24,.95)';
  const lit = (g, color, x, y, w, h) => { for (let i = 5; i > 0; i--) r(g, color, x - i * 14, y - i * 10, w + i * 28, h + i * 20); };      // its light on the wall

  // { room, over, wide, up, down }. room(g, w, h, x, y): everything behind the picture, which has its corner at x, y. over(g, x, y, w, h): anything on
  // top of the glass, which is there. wide(w), up, down: how much bigger the glass is than the picture, on each side, above, and below
  const tv = {
    room(g, w, h, x, y) {
      r(g, '#0c0b16', 0, 0, w, h); r(g, '#14121e', 0, y + H + 24, w, h);
      const X = x - 14, Y = y - 12, sw = W + 28, sh = H + 36;
      lit(g, 'rgba(130,140,200,.03)', X, Y, sw, sh);
      for (let i = 0; i < 16; i++) { r(g, '#8a86a0', Math.round(x + W / 2 - 6 - i * 1.6), Y - 1 - i, 2, 1); r(g, '#8a86a0', Math.round(x + W / 2 + 6 + i * 1.6), Y - 1 - i, 2, 1); }
      r(g, '#4a4658', x + W / 2 - 12, Y - 3, 26, 3);
      r(g, '#1a1010', X + 16, Y + sh, 10, 5); r(g, '#1a1010', X + sw - 26, Y + sh, 10, 5);
      r(g, '#1a1010', X, Y, sw, sh); r(g, '#7a4a28', X + 1, Y + 1, sw - 2, sh - 2); r(g, '#a06a3a', X + 1, Y + 1, sw - 2, 2); r(g, '#54301a', X + 1, Y + sh - 4, sw - 2, 3);
      for (let j = 7; j < sh - 6; j += 5) r(g, '#6c4022', X + 3 + j * 7 % 11, Y + j, sw - 16 - j * 5 % 17, 1);        // the grain
      r(g, '#2a2830', x - 6, y - 5, W + 12, H + 10); r(g, '#121018', x - 3, y - 3, W + 6, H + 6);
      const base = y + H + 9;
      for (let i = 0; i < 26; i++) r(g, '#3a2010', x + 2 + i * 4, base, 2, 9);
      for (const k of [W - 40, W - 18]) { r(g, '#1a1010', x + k, base - 1, 11, 11); r(g, '#c4c0cc', x + k + 1, base, 9, 9); r(g, '#8a8698', x + k + 2, base + 1, 7, 7); r(g, '#1a1010', x + k + 5, base + 1, 1, 5); }
    },
  };
  const monitor = {                                  // on a desk, with its computer out of sight
    room(g, w, h, x, y) {
      r(g, '#101420', 0, 0, w, h); r(g, '#3a2a20', 0, y + H + 21, w, h); r(g, '#54402e', 0, y + H + 21, w, 1);
      const X = x - 14, Y = y - 13, sw = W + 28, sh = H + 31;
      lit(g, 'rgba(120,170,170,.03)', X, Y, sw, sh);
      r(g, '#2a2018', x + 20, y + H + 25, W - 40, 2);
      r(g, '#4a4438', x + 58, Y + sh, W - 116, 4); r(g, '#9a917c', x + 60, Y + sh, W - 120, 3); r(g, '#4a4438', x + 34, Y + sh + 3, W - 68, 5); r(g, '#d8cfb8', x + 35, Y + sh + 3, W - 70, 2); r(g, '#b0a78e', x + 35, Y + sh + 5, W - 70, 2);
      r(g, '#4a4438', X, Y + 1, sw, sh - 2); r(g, '#4a4438', X + 1, Y, sw - 2, sh); r(g, '#d8cfb8', X + 1, Y + 1, sw - 2, sh - 2); r(g, '#efe8d6', X + 1, Y + 1, sw - 2, 2); r(g, '#efe8d6', X + 1, Y + 1, 2, sh - 2);
      r(g, '#a89f88', X + sw - 3, Y + 2, 2, sh - 3); r(g, '#a89f88', X + 2, Y + sh - 3, sw - 3, 2);
      for (let i = 0; i < 4; i++) r(g, ['#b0a78e', '#9a917c', '#6a6454', '#2a2824'][i], x - 7 + i * 2, y - 6 + i * 2 - (i > 2 ? 1 : 0), W + 14 - i * 4, H + 12 - i * 4 + (i > 2 ? 2 : 0));
      const base = y + H + 9;
      ['#ff5fa2', '#ffcf5a', '#5ff0e0', '#7a8cff'].forEach((c, i) => r(g, c, x + 4 + i * 4, base, 3, 5)); Font.draw(g, 'BEIGE', x + 24, base, '#7a725e');
      r(g, '#6a6454', x + W - 24, base - 1, 18, 7); r(g, '#c4bba4', x + W - 23, base, 16, 5); r(g, '#2a6a3a', x + W - 32, base + 1, 4, 3); r(g, '#58f07a', x + W - 31, base + 1, 2, 2);
    },
  };
  const cabinet = {                                  // from right in front of it, down to the floor if there's room
    room(g, w, h, x, y) {
      r(g, '#0a0818', 0, 0, w, h);
      for (let i = 0; i < 40; i++) r(g, ['#2a1c50', '#1c2c54', '#40204a'][i % 3], i * 97 % w, i * 61 % h, 2, 2);       // other machines, far off
      lit(g, 'rgba(170,90,220,.03)', x - 14, y - 26, W + 28, h);
      const X = x - 14, top = y - 28, sw = W + 28, deck = y + H + 6;
      r(g, '#05040c', X, top, sw, h); r(g, '#2c3a9a', X + 1, top + 1, 8, h); r(g, '#5a6ae0', X + 1, top + 1, 2, h); r(g, '#2c3a9a', X + sw - 9, top + 1, 8, h); r(g, '#5a6ae0', X + sw - 3, top + 1, 2, h);
      r(g, '#17142a', X + 9, top + 1, sw - 18, h);
      r(g, '#fff0c0', X + 11, top + 3, sw - 22, 17); r(g, '#30185a', X + 12, top + 4, sw - 24, 15);      // the marquee, lit from inside
      ['#ff5fa2', '#ff8a5a', '#ffcf5a', '#5ff0e0', '#7a8cff'].forEach((c, i) => { r(g, c, X + 12, top + 6 + i * 2, sw - 24, 1); r(g, c, X + 12, top + 7 + i * 2, 24 - i * 4, 1); r(g, c, X + sw - 36 + i * 4, top + 7 + i * 2, 24 - i * 4, 1); });
      r(g, '#30185a', x + W / 2 - 47, top + 4, 94, 15); Font.draw(g, 'INSERT STORY', x + W / 2, top + 9, '#fff0c0', 1, 0.5);
      r(g, '#05040c', x - 3, y - 3, W + 6, H + 6);
      r(g, '#05040c', X - 4, deck - 1, sw + 8, 25); r(g, '#d8344a', X - 3, deck, sw + 6, 20); r(g, '#ff7a6a', X - 3, deck, sw + 6, 1); r(g, '#8f2434', X - 3, deck + 20, sw + 6, 3);
      r(g, '#ffcf5a', X - 3, deck + 3, sw + 6, 1); r(g, '#ffcf5a', X - 3, deck + 17, sw + 6, 1);
      r(g, '#05040c', x + 38, deck + 8, 14, 6); r(g, '#8a86a0', x + 44, deck + 3, 2, 8); r(g, '#05040c', x + 40, deck - 4, 10, 9); r(g, '#ffcf5a', x + 41, deck - 3, 8, 7); r(g, '#fff3b0', x + 42, deck - 2, 3, 2);
      [['#5ff0e0', 0], ['#ffcf5a', 18], ['#f4f1e4', 36]].forEach(([c, k]) => { r(g, '#05040c', x + 130 + k, deck + 6, 12, 8); r(g, c, x + 131 + k, deck + 6, 10, 6); r(g, 'rgba(0,0,0,.25)', x + 131 + k, deck + 10, 10, 2); });
      const door = deck + 38;                        // where the quarters go
      r(g, '#05040c', x + 58, door - 1, W - 116, 62); r(g, '#3a3650', x + 59, door, W - 118, 60); r(g, '#5a5672', x + 59, door, W - 118, 1);
      for (const k of [72, 114]) { r(g, '#05040c', x + k, door + 10, 22, 26); r(g, '#c03a2a', x + k + 2, door + 12, 18, 22); r(g, '#ff8a6a', x + k + 2, door + 12, 18, 2); r(g, '#05040c', x + k + 10, door + 16, 2, 13); }
    },
  };
  const mirror = {                                   // nothing but glass, whatever it is: a phone, a tablet, a monitor, a TV
    wide: w => Math.max(8, Math.min(48, Math.floor((w - W) / 2) - 6)), up: 5, down: 5,
    room(g, w, h, x, y) {
      r(g, '#1c1d22', 0, 0, w, h);
      const k = this.wide(w), X = x - k - 5, Y = y - 10, sw = W + k * 2 + 10, sh = H + 20;
      lit(g, 'rgba(200,205,220,.02)', X, Y, sw, sh);
      for (const [c, i] of [['#6a6c76', 0], ['#050507', 1]]) for (let j = 0; j < 5; j++) { const cut = [5, 3, 2, 1, 0][j]; r(g, c, X + i + cut, Y + i + j, sw - (i + cut) * 2, sh - (i + j) * 2); }
    },
    over(g, x, y, w, h) { for (let j = 0; j < h; j++) { r(g, 'rgba(255,255,255,.05)', x + w - 60 - Math.round(j * 0.5), y + j, 30, 1); r(g, 'rgba(255,255,255,.04)', x + w - 24 - Math.round(j * 0.5), y + j, 8, 1); } },      // the room, in the glass
  };
  const headset = {                                  // from the inside: two round lenses that nearly make one view, and your nose
    wide: w => Math.max(8, Math.min(68, Math.floor((w - W) / 2) - 3)), up: 22, down: 25,
    room(g, w, h) { r(g, '#040406', 0, 0, w, h); for (let i = 0; i < 160; i++) r(g, '#0b0b10', i * 83 % w, i * 131 % h, 3, 1); },       // foam, in the dark
    over(g, x, y, w, h) {
      const R = 58, mid = x + w / 2, black = '#040406';
      for (let j = 0; j < h; j++) {
        const d = Math.max(0, R - j - 0.5, j + 0.5 - (h - R)), cut = Math.round((R - Math.sqrt(Math.max(0, R * R - d * d))) * 0.8);
        [[14, .2], [9, .25], [5, .35], [2, .5]].forEach(([n, a]) => { r(g, `rgba(4,4,6,${a})`, x + cut, y + j, n, 1); r(g, `rgba(4,4,6,${a})`, x + w - cut - n, y + j, n, 1); });
        r(g, 'rgba(255,95,162,.5)', x + cut, y + j, 1, 1); r(g, 'rgba(95,240,224,.5)', x + w - cut - 1, y + j, 1, 1);
        r(g, black, x, y + j, cut, 1); r(g, black, x + w - cut, y + j, cut, 1);
        const nose = j - (h - 24), brow = 8 - j;
        if (nose > 0) { const n = Math.round(6 + nose * nose * 0.07); r(g, 'rgba(4,4,6,.5)', mid - n - 3, y + j, n * 2 + 6, 1); r(g, black, mid - n, y + j, n * 2, 1); }
        if (brow > 0) { const n = brow * 3; r(g, black, mid - n, y + j, n * 2, 1); }
      }
      r(g, 'rgba(4,4,6,.5)', x, y, w, 3); r(g, 'rgba(4,4,6,.5)', x, y + h - 3, w, 3);
    },
  };
  const SCREENS = [tv, monitor, cabinet, mirror, headset];

  function open() {
    let page = 'title', cursor = 0, chosen = null, time = 0, flick = 0.5, frame = -1, box = null, corner = null;       // flick: how much longer the channel is changing. box: where the picture is
    const first = Math.floor(Math.random() * SCREENS.length);
    const saved = id => Stories[id].title + ', ' + Story.year(id), last = Save.last();
    const turn = (to, at = 0) => { page = to; cursor = at; flick = 0.25; Sound.hiss(0.2, 0.03); };
    const resume = id => Engine.tune(() => Story.go(id));
    let picked = {}, model = null;                   // picked: the colors chosen so far, by name. model: who's wearing them
    const age = id => Stories[id].year - Cast[id].born;
    const wear = () => { model = Mannequin.model(chosen, picked, age(chosen)); };
    const begin = () => { const { skin, shirt, pants } = Cast[chosen].look; picked = { skin, shirt, pants }; wear(); turn('look', 3); };
    const color = (kind, y) => ({
      text: kind.toUpperCase(), y, size: 1, kind, x: 78, w: W - 92,
      by(n) { const names = Object.keys(Mannequin.COLORS[kind]); picked[kind] = names[(names.indexOf(picked[kind]) + n + names.length) % names.length]; wear(); Sound.tone(520, 700, 0.06, 0.03); },
      pick() { this.by(1); },
    });
    // What there is to choose on each page: { text, more, y, size, pick }
    const rows = () => ({
      title: () => {
        const fresh = { text: 'NEW GAME', y: last ? 111 : 94, size: 2, pick: () => turn('stories') }, settings = { text: 'SETTINGS', y: last ? 129 : 116, size: 2, pick: () => Settings.open() };
        return last ? [{ text: 'CONTINUE', more: saved(last), y: 84, size: 2, pick: () => resume(last) }, fresh, settings] : [fresh, settings];
      },
      stories: () => Object.entries(Stories).map(([id, { title }], n) => ({ text: title, y: 50 + n * 12, size: 1, pick: () => { chosen = id; if (Save.has(id)) turn('sure'); else begin(); } })),
      look: () => [color('skin', 48), color('shirt', 66), color('pants', 84), { text: 'START', y: 112, size: 2, x: 78, w: W - 92, pick: () => Engine.tune(() => Story.start(chosen, picked)) }],
      sure: () => [{ text: 'CONTINUE THIS STORY', y: 94, size: 1, pick: () => resume(chosen) }, { text: 'ERASE IT AND START OVER', y: 110, size: 1, pick: begin }],
    })[page]();
    const tall = it => it.size * 5 + 8 + (it.more ? 9 : 0) + (it.by ? 2 : 0);
    const back = () => { if (page === 'look' && Save.has(chosen)) turn('sure', 1); else if (page === 'sure' || page === 'look') turn('stories', Object.keys(Stories).indexOf(chosen)); else if (page === 'stories') turn('title', last ? 1 : 0); };
    const pick = () => { const it = rows()[cursor]; if (!it.by) Sound.tone(520, 1040, 0.12, 0.04); it.pick(); };
    function on(n) { if (n !== cursor) Sound.tone(660, 660, 0.03, 0.02); cursor = n; }

    // Noise, gray and never the same twice. Less of it where there's something to read
    function fuzz(g, x, y, w, h) {
      const now = calm.matches ? 0 : Math.floor(time * 20);
      if (now !== frame) {
        frame = now;
        const s = snow.getContext('2d'), image = s.createImageData(snow.width, snow.height), px = new Uint32Array(image.data.buffer);
        for (let i = 0; i < px.length; i++) { const v = 20 + Math.random() * 190 | 0; px[i] = 0xff000000 | (v + 10) << 16 | v << 8 | v; }
        s.putImageData(image, 0, 0);
      }
      g.imageSmoothingEnabled = false; g.drawImage(snow, 0, 0, w / 2, h / 2, x, y, w, h);
    }
    function name(g) {                               // the picture almost comes in: now and then some lines of it slip sideways
      const x = W / 2, y = 20, slip = !calm.matches && time % 5 > 4.6 ? Math.floor(time * 20) % 7 : -1;
      r(g, 'rgba(12,11,24,.93)', 12, 10, W - 24, 70);
      for (let j = 0; j < 5; j++) {
        const off = slip === j ? 7 : slip === j + 1 ? -4 : 0;
        g.save(); g.beginPath(); g.rect(0, y + j * 8, W, 8); g.clip();
        Font.draw(g, 'STATIC', x + off - 2, y, PINK, 8, 0.5); Font.draw(g, 'STATIC', x + off + 2, y, CYAN, 8, 0.5); Font.draw(g, 'STATIC', x + off, y, LIGHT, 8, 0.5);
        g.restore();
      }
      Font.draw(g, 'OUR VIDEO GAME STORIES', x, y + 48, GOLD, 1, 0.5);
    }
    function choices(g) {
      rows().forEach((it, n) => {
        const here = n === cursor, w = it.w || it.size === 2 ? Math.min(W - 12, Math.max(128, Font.width(it.more || '') + 12)) : W - 28, x = it.x === undefined ? (W - w) / 2 : it.x;
        if (here) r(g, '#35509a', x, it.y - 4, w, tall(it)); else if (page === 'title') r(g, 'rgba(12,11,24,.93)', x, it.y - 4, w, tall(it));
        if (it.by) { swatch(g, it, here, x, w); return; }
        Font.draw(g, it.text, x + w / 2, it.y, here ? '#ffffff' : '#b8b4d0', it.size, 0.5);
        if (it.more) Font.draw(g, it.more, W / 2, it.y + 13, here ? '#c8d4ff' : GRAY, 1, 0.5);
      });
    }
    function swatch(g, { text, kind, y }, here, x, w) {      // which color it is, between two arrows
      const [dark, mid, light] = Mannequin.COLORS[kind][picked[kind]], ink = here ? '#ffffff' : '#b8b4d0', at = x + 36, end = x + w - 9;
      Font.draw(g, text, x + 5, y + 1, ink);
      for (let i = 0; i < 4; i++) { r(g, ink, at + i, y + 3 - i, 1, i * 2 + 1); r(g, ink, end + 3 - i, y + 3 - i, 1, i * 2 + 1); }
      r(g, '#05040c', at + 8, y - 2, 13, 11); r(g, mid, at + 9, y - 1, 11, 9); r(g, light, at + 9, y - 1, 11, 2); r(g, dark, at + 9, y + 6, 11, 2);
      Font.draw(g, picked[kind], at + 26, y + 1, ink);
    }
    function person(g, id, mid) {                    // whose story it is, as they are when it starts
      const year = Story.year(id);                   // but not their initials: whoever plays them has their own, so nobody knows until there's a high score
      Mannequin.draw(g, shown[id] || (shown[id] = Mannequin.model(id, year && Save.peek(id, 'look'), age(id))), mid - 26, 152, Dir.down, 'stand');
      Font.draw(g, year ? 'SAVED IN ' + year : 'NOT STARTED YET', mid - 4, 133, year ? CYAN : GRAY);
    }
    const shown = {};
    function picture(g, x, y, w, h) {                // x, y, w, h: all of the glass. 0, 0 is the corner of the picture
      const mid = W / 2;
      fuzz(g, x, y, w, h);
      if (page === 'title') {
        name(g); choices(g);
        const help = Input.touch ? 'TAP ONE' : Input.pair('up', 'down') + ', THEN ' + Input.name('action'), wide = Math.max(100, Font.width(help) + 10);
        r(g, 'rgba(12,11,24,.93)', mid - wide / 2, 145, wide, 11); Font.draw(g, help, mid, 148, GRAY, 1, 0.5);
      } else {
        r(g, SHADE, x, y, w, h);
        if (page === 'stories') {
          Font.draw(g, 'WHOSE EXPERIENCE', mid, 14, GOLD, 2, 0.5); Font.draw(g, 'SHALL WE PLAY?', mid, 29, GOLD, 2, 0.5);
          choices(g);
          Font.draw(g, 'SUBMIT YOUR OWN TO JIYUIYDI@GMAIL.COM', mid, 51 + rows().length * 12, '#6a6688', 1, 0.5);       // the last line of the menu, but not one to choose
          person(g, Object.keys(Stories)[cursor], mid);
        } else if (page === 'look') {
          Font.draw(g, 'HOW WILL THEY LOOK?', mid, 12, GOLD, 2, 0.5);
          Mannequin.draw(g, model, 44, 126, calm.matches ? Dir.down : [1, 0, 3, 2][Math.floor(time / 1.2) % 4], 'stand', 0, 2);
          choices(g);
          Font.draw(g, Input.touch ? 'TAP THE ARROWS' : Input.pair('left', 'right') + ' TO CHANGE', mid, 146, GRAY, 1, 0.5);
        } else {
          Font.draw(g, 'YOU HAVE BEEN HERE', mid, 24, GOLD, 2, 0.5);
          Font.draw(g, 'THIS STORY HAS A SAVED GAME:', mid, 50, LIGHT, 1, 0.5); Font.draw(g, saved(chosen), mid, 64, CYAN, 1, 0.5);
          choices(g);
        }
        corner = { x: W - 17, y: 4, w: 13, h: 13 };  // the way back, for a finger or a mouse
        r(g, GRAY, corner.x, corner.y, 13, 13); r(g, '#0c0b18', corner.x + 1, corner.y + 1, 11, 11);
        for (let i = 0; i < 5; i++) { r(g, LIGHT, corner.x + 4 + i, corner.y + 4 + i, 1, 1); r(g, LIGHT, corner.x + 8 - i, corner.y + 4 + i, 1, 1); }
      }
      if (flick > 0) fuzz(g, x, y, w, h);
      for (let j = 0; j < h; j += 2) r(g, 'rgba(0,0,0,.13)', x, y + j, w, 1);
      for (let i = 0; i < 5; i++) for (const j of [y + i, y + h - 1 - i]) { const n = [5, 3, 2, 1, 1][i]; r(g, '#0a0a10', x, j, n, 1); r(g, '#0a0a10', x + w - n, j, n, 1); }      // round corners
    }
    Engine.set({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (SETW + 2), h / (SETH + 4)) * 4) / 4),
      update(dt) {
        time += dt; flick = Math.max(0, flick - dt);
        if (Input.hit('cancel')) { back(); return; }
        const list = rows(), by = Input.hit('up') ? -1 : Input.hit('down') ? 1 : 0;
        if (by) on((cursor + by + list.length) % list.length);
        const way = Input.hit('left') ? -1 : Input.hit('right') ? 1 : 0;
        if (way && list[cursor].by) list[cursor].by(way);
        if (Input.hit('action')) pick();
      },
      pointer(type, x, y) {
        if (!box || type === 'up') return;
        x -= box.x; y -= box.y;
        if (type === 'down' && page !== 'title' && corner && x >= corner.x - 4 && x < corner.x + 17 && y >= -4 && y < corner.y + 17) { back(); return; }
        const n = rows().findIndex(it => x >= (it.x || 20) && x < (it.x ? it.x + it.w : W - 20) && y >= it.y - 4 && y < it.y - 4 + tall(it));
        if (n < 0) return;
        on(n);
        const it = rows()[n];
        if (type === 'down') { if (it.by) it.by(x < it.x + it.w / 2 + 16 ? -1 : 1); else pick(); }
      },
      draw(g, w, h) {
        const x = Math.floor((w - W) / 2), y = Math.floor((h - SETH) / 2) + ABOVE, on = SCREENS[(first + Math.floor(time / EACH)) % SCREENS.length];
        const wide = on.wide ? on.wide(w) : 0, up = on.up || 0, sw = W + wide * 2, sh = H + up + (on.down || 0), s = screen.getContext('2d');
        box = { x, y };
        on.room(g, w, h, x, y);
        if (screen.width !== sw || screen.height !== sh) { screen.width = sw; screen.height = sh; }
        s.setTransform(1, 0, 0, 1, wide, up); picture(s, -wide, -up, sw, sh);
        g.drawImage(screen, x - wide, y - up);
        if (on.over) on.over(g, x - wide, y - up, sw, sh);
      },
    });
  }
  return { open };
})();
