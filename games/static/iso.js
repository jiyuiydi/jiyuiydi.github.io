'use strict';
// Isometric drawing. The ground is a grid: +x runs down-right on screen, +y down-left, z straight up in pixels.
// Flat pictures are painted head-on, then slid column by column onto a wall, which keeps every pixel crisp.
const Iso = (() => {
  const HALF_W = 16, HALF_H = 8;                    // half of one tile on screen
  const at = (x, y, z = 0) => [(x - y) * HALF_W, (x + y) * HALF_H - z];
  const ground = (sx, sy) => [(sx / HALF_W + sy / HALF_H) / 2, (sy / HALF_H - sx / HALF_W) / 2];

  function poly(g, points, color) {                 // no soft edges, unlike the canvas's own fill
    g.fillStyle = color;
    const ys = points.map(p => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const c = y + 0.5, xs = [];
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length];
        if (ay <= c !== by <= c) xs.push(ax + (c - ay) / (by - ay) * (bx - ax));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]), 1);
    }
  }
  const flat = (g, x0, y0, x1, y1, z, color) => poly(g, [at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)], color);

  function picture(w, h, paint) {
    const c = makeCanvas(w, h), p = c.getContext('2d');
    if (typeof paint === 'string') { p.fillStyle = paint; p.fillRect(0, 0, w, h); } else paint(p, w, h);
    return c;
  }
  // The side facing +y (down-left). Its picture runs from x0 to x1. paint is a color or a function (g, w, h).
  function faceY(g, x0, x1, y, z, h, paint) {
    const w = Math.round((x1 - x0) * HALF_W), c = picture(w, h, paint), [sx, sy] = at(x0, y, z + h);
    for (let i = 0; i < w; i++) g.drawImage(c, i, 0, 1, h, Math.round(sx) + i, Math.round(sy) + (i >> 1), 1, h);
  }
  // The side facing +x (down-right). Its picture runs from y1 to y0, left to right as you look at it.
  function faceX(g, x, y0, y1, z, h, paint) {
    const w = Math.round((y1 - y0) * HALF_W), c = picture(w, h, paint), [sx, sy] = at(x, y1, z + h);
    for (let i = 0; i < w; i++) g.drawImage(c, i, 0, 1, h, Math.round(sx) + i, Math.round(sy) - (i + 1 >> 1), 1, h);
  }
  function box(g, x0, y0, x1, y1, z0, z1, paint) {   // paint: { top, x, y }
    flat(g, x0, y0, x1, y1, z1, paint.top);
    faceY(g, x0, x1, y1, z0, z1 - z0, paint.y);
    faceX(g, x1, y0, y1, z0, z1 - z0, paint.x);
  }

  // Something that stands on the ground, painted once. draw(g) uses at() coordinates.
  function solid(x, y, w, d, h, draw) {
    const left = (x - y - d) * HALF_W - 8, top = (x + y) * HALF_H - h - 8;
    const art = makeCanvas((w + d) * HALF_W + 16, (w + d) * HALF_H + h + 16), g = art.getContext('2d');
    g.translate(-left, -top);
    draw(g);
    return { x0: x, y0: y, x1: x + w, y1: y + d, draw: to => to.drawImage(art, left, top) };
  }

  function carton(x, y, w, d, tall, tape, z = 0) {   // a cardboard box, taped shut. z: on top of something else
    return solid(x, y, w, d, tall + z, g => {
      const card = c => (p, pw, ph) => { p.fillStyle = c; p.fillRect(0, 0, pw, ph); p.fillStyle = tape; p.fillRect(pw / 2 - 1, 0, 3, ph >> 1); };
      box(g, x + 0.1, y + 0.1, x + w - 0.1, y + d - 0.1, z, z + tall, { top: '#c89a62', y: card('#a87a48'), x: card('#8a6238') });
      flat(g, x + 0.1, y + d / 2 - 0.08, x + w - 0.1, y + d / 2 + 0.08, z + tall, tape);
    });
  }

  // Draws things back to front. Each has a footprint x0, y0, x1, y1.
  function paintInOrder(g, items) {
    const behind = (a, b) => (a.x1 <= b.x0 || a.y1 <= b.y0) && !(b.x1 <= a.x0 || b.y1 <= a.y0);
    const done = new Set();
    const visit = item => {
      if (done.has(item)) return;
      done.add(item);
      for (const other of items) if (other !== item && behind(other, item)) visit(other);
      item.draw(g);
    };
    items.forEach(visit);
  }
  return { HALF_W, HALF_H, at, ground, poly, flat, faceX, faceY, box, solid, carton, paintInOrder };
})();

// Directions, clockwise on screen. The arrow keys turn a little clockwise too: right walks down-right.
const Dir = { right: 0, down: 1, left: 2, up: 3, dx: [1, 0, -1, 0], dy: [0, 1, 0, -1] };
