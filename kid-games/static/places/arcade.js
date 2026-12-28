'use strict';
// The arcade: one room, a master light switch, and cabinets with room for a crowd around each.
// Three have a game: Manga Man, Vague, and Breadline. Every cabinet is always on, and glows when the lights are off.
(() => {
  const { at, flat, faceX, faceY, HALF_H } = Iso;
  const W = 15, D = 12, WALL = 86, EXIT_Y = 6, SWITCH_X = 14;
  let lights = false, steady = 0;                    // steady: when the tubes stop flickering

  // Each stands on (x, y) and the next tile toward dir: 1 is +y, 0 is +x. Two empty tiles between them.
  // Those without a game yet do have high scores: scores is [id, badge color, the top one, whose it is if not the usual kid's]
  const blank = Machine.blank, cabinets = [
    { x: 3, y: 0, dir: 1, art: blank('#2f5fa8', '#1f3f78', '#4a8ae0', '#cfe2f2', 0), scores: ['blue', '#4a8ae0', 84200] },
    { x: 6, y: 0, dir: 1, art: Games['manga-man'].art, game: 'manga-man' },
    { x: 9, y: 0, dir: 1, art: Games.vague.art, game: 'vague' },
    { x: 12, y: 0, dir: 1, art: Games.breadline.art, game: 'breadline' },
    { x: 0, y: 4, dir: 0, art: blank('#b85424', '#80381a', '#f08040', '#fff3c4', 1), scores: ['orange', '#f08040', 31900, 'ZOE'] },
    { x: 0, y: 7, dir: 0, art: blank('#1f7f86', '#15585e', '#38a8b0', '#ff5fa2', 2), scores: ['teal', '#38c8b8', 127500, 'GUS'] },
    { x: 0, y: 10, dir: 0, art: blank('#b8862e', '#80601f', '#e8b848', '#a83238', 0), scores: ['yellow', '#f0d048', 6640] },
  ];
  for (const c of cabinets) {
    if (c.scores) { const [id, color, top, champ] = c.scores; Scores.register(id, { title: id, unit: 'POINTS', color, top, step: 10, champ }); }
    c.live = [0, 1].map(n => Machine.build(c.x, c.y, c.dir, c.art, n));
    c.tile = c.dir ? { x: c.x, y: c.y + 1 } : { x: c.x + 1, y: c.y };      // the half you touch
  }
  const sparks = c => {                               // something worth cheering just happened on this one
    const s = People.spark(c.machine), { x, y } = c.tile;
    const [x0, y0] = c.dir ? [x, y + 1] : [x + 1, y];
    return s && { x0, y0, x1: x + 1.01, y1: y + 1.01, draw: g => Machine.sparks(g, ...at(x + 0.5, y + 0.5, 44), s.power, s.t) };
  };

  function ground(g) {
    for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
      flat(g, x, y, x + 1, y + 1, 0, (x + y) % 2 ? '#4b3f74' : '#55488a');
      const [sx, sy] = at(x + 0.5, y + 0.5); g.fillStyle = (x * 3 + y) % 4 ? '#6d5fae' : '#d9608f'; g.fillRect(sx - 1, sy, 3, 1);
    }
    const paper = (p, w, h) => {
      p.fillStyle = '#3f6f86'; p.fillRect(0, 0, w, h);
      p.fillStyle = '#4b7f97'; for (let i = 0; i < w; i += 16) p.fillRect(i, 0, 8, h);
      p.fillStyle = '#f0b04a'; p.fillRect(0, 12, w, 2); p.fillStyle = '#d9604c'; p.fillRect(0, 15, w, 2);
      p.fillStyle = '#2a2440'; p.fillRect(0, h - 5, w, 5);
    };
    faceY(g, 0, W, 0, 0, WALL, paper);
    faceX(g, 0, 0, D, 0, WALL, (p, w, h) => { paper(p, w, h); p.fillStyle = 'rgba(20,20,50,.2)'; p.fillRect(0, 0, w, h); });
    flat(g, -0.25, -0.25, W, 0, WALL, '#241f38'); flat(g, -0.25, -0.25, 0, D, WALL, '#241f38');
    faceY(g, 0, W, D, -8, 8, '#2a2440'); faceX(g, W, 0, D, -8, 8, '#211c34');
    flat(g, W - 1, EXIT_Y, W, EXIT_Y + 1, 0, '#8a5a3c'); flat(g, W - 0.9, EXIT_Y + 0.1, W - 0.1, EXIT_Y + 0.9, 0, '#b07a50');       // doormat
  }
  const switchPlate = {
    x0: SWITCH_X, y0: -1, x1: SWITCH_X + 1, y1: 0,
    draw: g => faceY(g, SWITCH_X + 0.25, SWITCH_X + 0.75, 0, 28, 12, (p, w, h) => {
      p.fillStyle = '#efe6cf'; p.fillRect(0, 0, w, h);
      p.fillStyle = '#8d8672'; p.fillRect(2, 2, 4, 8);
      p.fillStyle = '#fff'; p.fillRect(2, lights ? 2 : 6, 4, 4);
      p.fillStyle = lights ? '#48c060' : '#ff5040'; p.fillRect(3, lights ? 8 : 3, 2, 1);
    }),
  };

  // Darkness, with holes where something glows
  let shade = null;
  function over(g, time, camera, w, h) {
    const left = steady - performance.now();
    if (lights && !(left > 0 && Math.floor(left / 60) % 2)) return;
    if (!shade || shade.width !== w || shade.height !== h) shade = makeCanvas(w, h);
    const s = shade.getContext('2d');
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, w, h); s.fillStyle = 'rgba(8,8,28,.8)'; s.fillRect(0, 0, w, h);
    s.translate(...camera); s.globalCompositeOperation = 'destination-out';
    const glow = (x, y, r, tall) => {
      for (const [size, alpha] of [[1, 0.25], [0.72, 0.4], [0.42, 0.7]]) {
        s.fillStyle = `rgba(0,0,0,${alpha})`;
        const ry = r * size * tall;
        for (let j = -Math.floor(ry); j <= ry; j++) { const half = Math.round(r * size * Math.sqrt(1 - (j / ry) ** 2)); s.fillRect(Math.round(x) - half, Math.round(y) + j, half * 2, 1); }
      }
    };
    const pulse = Math.sin(time * 9) > 0.6 ? 1 : 0;
    for (const { x, y, dir } of cabinets) {            // the screen, then the floor in front of it
      glow(...(dir ? at(x + 0.6, y + 1.2, 34) : at(x + 1.2, y + 0.6, 34)), 32 + pulse, 1);
      glow(...(dir ? at(x + 0.5, y + 2.6) : at(x + 2.6, y + 0.5)), 52 + pulse, 0.5);
    }
    glow(...at(SWITCH_X + 0.5, 0, 34), 11, 1);
    glow(...at(W - 0.5, EXIT_Y + 0.5), 34, 0.5);
    g.drawImage(shade, -camera[0], -camera[1]);
  }

  Places.arcade = Place({
    w: W, d: D, pad: 1, back: '#0c0b14', still: true, indoors: true, ground, over, left: Cabinet.drop,
    solids: cabinets.map(c => ({ ...c.live[0], draw: g => c.live[Math.floor(performance.now() / 450 + c.x + c.y) % 2].draw(g) })),
    moving: () => [switchPlate, ...cabinets.map(sparks).filter(Boolean)],
    machines: cabinets.map(c => c.machine = { front: c.dir ? [c.x, c.y + 2] : [c.x + 2, c.y], dir: c.dir ? 3 : 2, popular: c.game ? 5 : 1 }),
    things: [
      ...cabinets.map(c => ({
        ...c.tile, top: 82, dir: c.dir ? 3 : 2, get label() { return !c.game ? 'LOOK' : Cabinet.waiting(c.game) ? 'RESUME' : 'PLAY'; },
        act: place => c.game ? Cabinet.open(c.game, People.crowd(c.machine), won => place.receive(won, c.x + 0.5 + (c.dir ? 0 : 0.6), c.y + 0.5 + (c.dir ? 0.6 : 0), 36)) : place.say((({ look, score }) => 'NOT READY FOR YOU YET. THE TOP SCORE IS ' + score + ', BY ' + look.initials + '.')(Scores.best(c.scores[0]))),
      })),
      { x: SWITCH_X, y: -1, dir: 3, label: 'LIGHTS', act: () => { lights = !lights; steady = performance.now() + 500; Sound.tone(900, 200, 0.05, 0.08); } },
    ],
    exits: [{ x: W, y: EXIT_Y, dir: 0, to: 'mainStreet', at: [4, 16, 0] }],
  });
})();
