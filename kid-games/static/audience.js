'use strict';
// The people watching you play, standing on both sides of the cabinet's close-up. On a tall narrow screen
// there is no room beside it, so they look over the top instead.
// watchers() says who they are right now: [{ who, look, adult, side, phase, lift }]   side: -1 left, 1 right
function Audience(watchers) {
  const SPEED = 110, STEP = 30, ZOOM = 2;            // pixels a second, and the room each one gets
  const seats = new Map();                           // who -> { x, y, tx, ty, side, last, leaving }
  let order = 0, size = '';

  // Where the nth of many on one side stands: rows of bleachers, filled from the front, or one line over the top
  function place(s, side, n, many) {
    const margin = s.left;
    if (margin >= 26) {
      const cols = Math.max(1, Math.min(4, Math.floor((margin - 8) / STEP))), row = Math.floor(n / cols), rows = Math.ceil(many / cols), gap = Math.min(STEP, Math.floor((s.H - 110) / Math.max(1, rows - 1)));
      const out = cols === 1 ? margin / 2 + (row % 2 ? 6 : -6) : 20 + n % cols * STEP + (row % 2 ? STEP / 2 : 0);
      return { x: side < 0 ? s.left - out : s.left + s.wide + out, y: s.H - 8 - row * gap };
    }
    const gap = Math.min(STEP, (s.W / 2 - 14) / many);
    return { x: s.W / 2 + side * (gap / 2 + n * gap), y: s.top + 34 };
  }

  function update(dt) {
    for (const [who, seat] of seats) {
      if (seat.tx === undefined) continue;
      const dx = seat.tx - seat.x, dy = seat.ty - seat.y, far = Math.hypot(dx, dy), go = Math.min(far, SPEED * dt);
      seat.moving = far > 0.5;
      if (seat.moving) { seat.x += dx / far * go; seat.y += dy / far * go; seat.walked += go / 34; seat.way = dx < 0 ? -1 : 1; }
      else if (seat.leaving) seats.delete(who);
    }
  }

  function draw(g, s) {
    if (s.left < 26 && s.top < 40) return;           // nowhere to put them
    const resized = size !== (size = s.W + ',' + s.H);
    const now = new Map(watchers().map(w => [w.who, w])), sides = { '-1': [], 1: [] };
    for (const [who, seat] of seats) { seat.leaving = !now.has(who); if (!seat.leaving) { seat.last = now.get(who); sides[seat.side].push(seat); } }
    for (const [who, w] of now) {
      if (seats.has(who)) continue;
      const side = sides[w.side].length > sides[-w.side].length + 1 ? -w.side : w.side;       // no crowding on one side
      const seat = { side, last: w, walked: 0, order: order++ };
      seats.set(who, seat); sides[side].push(seat);
    }
    for (const side of [-1, 1]) {                    // kids in front
      const list = sides[side].sort((a, b) => a.last.adult - b.last.adult || a.order - b.order);
      list.forEach((seat, n) => {
        const { x, y } = place(s, side, n, list.length);
        if (seat.tx === undefined) { seat.x = side < 0 ? -24 : s.W + 24; seat.y = y; }
        seat.tx = x; seat.ty = y;
        if (resized) { seat.x = x; seat.y = y; }     // also when the close-up opens: they were already here
      });
    }
    for (const seat of seats.values()) if (seat.leaving) { seat.tx = seat.side < 0 ? -24 : s.W + 24; seat.ty = seat.y; }
    for (const seat of [...seats.values()].sort((a, b) => a.y - b.y || b.last.adult - a.last.adult)) {
      const toward = seat.moving ? seat.way : -seat.side, { look, phase, lift } = seat.last;
      Mannequin.draw(g, look, Math.round(seat.x), Math.round(seat.y), toward > 0 ? Dir.right : Dir.down, seat.moving ? seat.walked : phase, seat.moving ? 0 : lift, ZOOM);
    }
  }
  return { update, draw, seats };
}
