'use strict';
// The arcade: a room of cabinets with room for a crowd around each, a master light switch, and a back room with two PCs.
// Every cabinet is always on, and glows when the lights are off. The back room is on the far side of the back left wall.
// Which machines are here, and whether it's an arcade at all, comes from history.js. When it's a clothing store, see store.js.
(() => {
  const { at, flat, faceX, faceY, HALF_H } = Iso;
  const W = 15, D = 12, WALL = 86, EXIT_Y = 6, SWITCH_X = 14, BACK_Y = 1;      // BACK_Y: the way to the back room
  const BW = 12, BD = 10, DOOR_Y = 6;                // the back room, and where you come in
  let lights = false, steady = 0;                    // steady: when the tubes stop flickering

  // Where the machines stand, see stations.js. There are two empty tiles between them, for the crowds.
  // They fill up in this order. The spot in the middle of the left wall comes after the other walls, since it's the first thing you see from the door.
  // The last four are a row in the middle of the floor. It's toward the lower left, to leave room behind it and on the way in
  const CABINETS = [[3, 0, 1], [6, 0, 1], [9, 0, 1], [12, 0, 1], [0, 4, 0], [0, 10, 0], [0, 7, 0], [5, 6, 1], [6, 6, 1], [7, 6, 1], [8, 6, 1]].map(([x, y, dir]) => ({ x, y, dir })), DESKS = [{ x: 7, y: 0, dir: 1 }, { x: 0, y: 4, dir: 0 }];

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
    faceX(g, 0, BACK_Y + 0.5 - DOOR.w / 32, BACK_Y + 0.5 + DOOR.w / 32, 0, DOOR.h, (p, w, h) => {      // a glimpse of the back room
      p.fillStyle = '#241f38'; p.fillRect(0, 0, w, h); p.fillStyle = '#6a4a34'; p.fillRect(2, 2, w - 4, h - 2);
      p.fillStyle = '#7c583e'; for (let i = 5; i < w - 2; i += 6) p.fillRect(i, 2, 3, h - 2);
      p.fillStyle = 'rgba(16,16,40,.4)'; p.fillRect(2, 2, w - 4, 5); p.fillRect(w - 7, 2, 5, h - 2);
      p.fillStyle = '#3c5a50'; for (let i = 2; i < w - 2; i++) p.fillRect(i, h - 5 - (i >> 2), 1, 5 + (i >> 2));
    });
    faceX(g, 0, BACK_Y, BACK_Y + 1, DOOR.h + 4, 11, (p, w, h) => { p.fillStyle = '#17132c'; p.fillRect(0, 0, w, h); Font.draw(p, 'PCS', w / 2, 3, '#5ff0e0', 1, 0.5); });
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

  // Darkness, with holes where something glows: [[x, y, size, how tall for its width]]
  let shade = null;
  const dark = glows => (g, time, camera, w, h) => {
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
    for (const [x, y, size, tall = 1] of glows) glow(x, y, size > 30 ? size + pulse : size, tall);
    g.drawImage(shade, -camera[0], -camera[1]);
  };
  const floor = ({ x, y, dir }) => [...(dir ? at(x + 0.5, y + 2.6) : at(x + 2.6, y + 0.5)), 52, 0.5];
  const screen = ({ x, y, dir }) => [...(dir ? at(x + 0.6, y + 1.2, 34) : at(x + 1.2, y + 0.6, 34)), 32];
  const poster = ({ x, y, dir }) => [...(dir ? at(x + 1.3, y, 58) : at(x, y + 1.3, 58)), 34];

  const toStreet = { x: W, y: EXIT_Y, dir: 0, to: 'mainStreet', at: [4, 23, 0] };
  const arcade = () => { const cabinets = Stock.in('arcade', CABINETS), front = Stations('arcade', cabinets); return {
    w: W, d: D, pad: 1, back: '#0c0b14', still: true, indoors: true, ground, left: to => to === 'backRoom' ? '' : Cabinet.drop(),
    over: dark([...cabinets.flatMap(c => [screen(c), floor(c)]), [...at(SWITCH_X + 0.5, 0, 34), 11], [...at(W - 0.5, EXIT_Y + 0.5), 34, 0.5], [...at(0, BACK_Y + 0.5, 34), 30, 1.3]]),
    solids: front.solids,
    moving: () => [switchPlate, ...front.sparks()],
    machines: front.machines,
    things: [
      ...front.things,
      { x: SWITCH_X, y: -1, dir: 3, label: 'LIGHTS', act: () => { lights = !lights; steady = performance.now() + 500; Sound.tone(900, 200, 0.05, 0.08); } },
    ],
    exits: [toStreet, { x: -1, y: BACK_Y, dir: 2, to: 'backRoom', at: [BW - 1, DOOR_Y, 2], door: true }],
  }; };
  Places.arcade = Place(({ use, allin }) => (use === 'clothing store' ? ClothingStore(W, D, WALL, toStreet, EXIT_Y, allin) : arcade()), () => ({ use: Today.world.buildings.arcade.use, allin: Object.values(Today.world.cast).some(it => it.machine === 'allin'), machines: Today.world.rooms.arcade }));

  // ---- the back room: wood panels and an old carpet. You come in from the right, just as you left the arcade ----
  function backGround(g) {
    for (let x = 0; x < BW; x++) for (let y = 0; y < BD; y++) {
      flat(g, x, y, x + 1, y + 1, 0, (x + y) % 2 ? '#3c5a50' : '#42645a');
      const [sx, sy] = at(x + 0.5, y + 0.5); g.fillStyle = '#5a8074'; g.fillRect(sx - 3, sy, 2, 1); g.fillRect(sx + 4, sy - 2, 1, 1); g.fillStyle = '#c89a4a'; if ((x * 5 + y * 3) % 7 === 0) g.fillRect(sx, sy + 1, 2, 1);
    }
    const panels = (p, w, h) => {
      p.fillStyle = '#7a5638'; p.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 8) { p.fillStyle = i % 24 ? '#845f3f' : '#70502f'; p.fillRect(i + 1, 0, 6, h); p.fillStyle = '#4e3624'; p.fillRect(i, 0, 1, h); for (let j = i * 7 % 23; j < h; j += 29) { p.fillStyle = '#6a4a30'; p.fillRect(i + 3, j, 1, 9); } }
      p.fillStyle = '#4e3624'; p.fillRect(0, h - 5, w, 5); p.fillRect(0, 0, w, 2);
    };
    faceY(g, 0, BW, 0, 0, WALL, panels);
    faceX(g, 0, 0, BD, 0, WALL, (p, w, h) => { panels(p, w, h); p.fillStyle = 'rgba(20,20,50,.22)'; p.fillRect(0, 0, w, h); });
    flat(g, -0.25, -0.25, BW, 0, WALL, '#2c2028'); flat(g, -0.25, -0.25, 0, BD, WALL, '#2c2028');
    faceY(g, 0, BW, BD, -8, 8, '#2c2028'); faceX(g, BW, 0, BD, -8, 8, '#221820');
    flat(g, BW - 1, DOOR_Y, BW, DOOR_Y + 1, 0, '#4b3f74'); flat(g, BW - 0.9, DOOR_Y + 0.1, BW - 0.1, DOOR_Y + 0.9, 0, '#6d5fae');      // the arcade's carpet starts here
  }
  Places.backRoom = Place(() => { const desks = Stock.in('backRoom', [], DESKS), back = Stations('backRoom', desks); return {
    w: BW, d: BD, pad: 1, back: '#0c0b14', still: true, indoors: true, ground: backGround,
    over: dark([...desks.flatMap(c => [screen(c), floor(c), poster(c)]), [...at(BW - 0.5, DOOR_Y + 0.5), 34, 0.5]]),
    solids: [...back.solids, Iso.carton(0, 0, 2, 1, 26, '#e0c890'), Iso.carton(0, 1, 1, 1, 18, '#d8d0b8')],
    moving: back.sparks,
    machines: back.machines,
    things: back.things,
    exits: [{ x: BW, y: DOOR_Y, dir: 0, to: 'arcade', at: [0, BACK_Y, 0] }],
  }; }, () => Today.world.rooms.backRoom);
})();
