'use strict';
// Games for the machines in people's living rooms. Each cartridge is one real thing, and it's always in one place: on a shelf at somebody's house, in their
// game machine, or in somebody's bag. So while it's in a machine nobody can carry it off, and if it's lent to someone, its owner doesn't have it.
//
// Where each one is comes from history.js, like everything else in the world: Today.world.cartridges[id] = { game, console, owner, since, place, at }
//   place    'shelf', 'console', or 'bag'
//   at       whose shelf, machine, or bag that is, one of the cast. someone else can only have one in their bag, and then it's their initials. owner: whose it really is. since: the year it came out
// What a game needs for this, in its art.js:
//   cartridge: { color, says, label(g, w, h) }    color: for its edge on the shelf. says: a line from the box. label: the picture on the front
//
//   Cartridges.shelf(who)       the ones that belong on that shelf, oldest first: what's on it, and its owner's others, wherever they are
//   Cartridges.inside(who)      the one in their machine, or null
//   Cartridges.carried()        the ones in the player's bag
//   Cartridges.get(id), title(id), where(id)    where: in words, or '' on its shelf
//   Cartridges.move(id, place, at)    the player puts it there. at: the player, if it doesn't say. a machine only holds one, so take that out first
//   Cartridges.small(g, id, x, y), front(g, id, x, y), edge(g, id, x, y, h)    pictures of one: 14 x 14, 72 x 84, and 7 wide
//   Cartridges.browse(who)      look through a shelf, and take some or put them back
const Cartridges = (() => {
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, INK = '#101018', PAPER = '#f4f1e4', GRAY = '#8a8698', BLUE = '#35509a';
  const every = () => Object.keys(Today.world.cartridges), get = id => Today.world.cartridges[id], me = () => Save.me, art = id => Games[get(id).game].cartridge, title = id => Games[get(id).game].title;
  const shelf = who => every().filter(id => get(id).owner === who || get(id).place === 'shelf' && get(id).at === who).sort((a, b) => get(a).since - get(b).since);
  const inside = who => every().find(id => get(id).place === 'console' && get(id).at === who) || null;
  const carried = () => every().filter(id => get(id).place === 'bag' && get(id).at === me());
  const move = (id, place, at = me()) => Today.did({ did: 'cartridge', id, place, at });
  function where(id) {
    const { place, at, console } = get(id), them = at.toUpperCase(), whose = at === me() ? '' : them + '\'S ';
    return place === 'bag' ? (whose ? them + ' HAS IT' : Inventory.hand === id ? 'IN YOUR HAND' : 'IN YOUR BAG') : place === 'console' ? 'IN ' + (whose || 'THE ') + Consoles[console].name : whose ? 'AT ' + whose + 'HOUSE' : '';
  }

  // ---- pictures ----
  const SHELL = { 'master-plan': ['#2c2c38', '#4a4a58', '#d8483c'], allin: ['#a8a49e', '#dcd8d0', '#5a5860'] }, shell = id => SHELL[get(id).console];      // each machine's have their own: [plastic, where the light hits it, stripe]
  function small(g, id, x, y) {
    const [body, light, stripe] = shell(id);
    r(g, INK, x + 1, y, 12, 14); r(g, body, x + 2, y + 1, 10, 12); r(g, light, x + 2, y + 1, 10, 1);
    r(g, PAPER, x + 3, y + 3, 8, 6); r(g, art(id).color, x + 4, y + 4, 6, 4); r(g, stripe, x + 3, y + 10, 8, 1); r(g, '#c8a83c', x + 4, y + 12, 6, 1);
  }
  function front(g, id, x, y) {
    const [body, light, stripe] = shell(id);
    r(g, INK, x, y, 72, 84); r(g, body, x + 1, y + 1, 70, 82); r(g, light, x + 1, y + 1, 70, 1);
    for (let j = 4; j < 12; j += 3) r(g, INK, x + 8, y + j, 56, 1);
    r(g, PAPER, x + 4, y + 14, 64, 56); r(g, stripe, x + 4, y + 66, 64, 2);
    g.save(); g.beginPath(); g.rect(x + 5, y + 15, 62, 50); g.clip(); g.translate(x + 5, y + 15); art(id).label(g, 62, 50); g.restore();
    r(g, INK, x + 8, y + 76, 56, 8); for (let i = 10; i < 62; i += 4) r(g, '#c8a83c', x + i, y + 77, 2, 6);
  }
  function edge(g, id, x, y, h) { r(g, INK, x, y, 7, h); r(g, art(id).color, x + 1, y + 1, 5, h - 2); r(g, PAPER, x + 2, y + 3, 3, Math.max(2, h >> 1)); r(g, shell(id)[2], x + 1, y + h - 4, 5, 1); }

  // ---- looking through a shelf ----
  function browse(who) {
    const W = 224, H = 176, EDGE = 24, ROW = 118; let corner = null, held = 0, spots = [];
    const list = () => shelf(who), first = list().findIndex(id => !where(id)); let cursor = Math.max(0, first);
    const leave = () => { Sound.tone(500, 250, 0.1, 0.04); Engine.pop(); }, here = id => get(id).place === 'shelf' && get(id).at === who, mine = id => get(id).place === 'bag' && get(id).at === me();
    const put = id => { move(id, 'shelf', who); Sound.tone(300, 180, 0.12, 0.05); cursor = Math.max(0, list().indexOf(id)); };
    function primary() {                             // out of the shelf, or back in
      const id = list()[cursor];
      if (id && here(id)) { move(id, 'bag'); Inventory.hand = id; Inventory.landed(); Sound.tone(260, 520, 0.12, 0.05); }
      else if (id && mine(id)) put(id); else Sound.tone(150, 110, 0.1);
    }
    const spare = () => Inventory.hand && Inventory.hand !== list()[cursor] ? Inventory.hand : null;      // something in hand, other than the one being looked at
    const go = by => { const to = Math.max(0, Math.min(list().length - 1, cursor + by)); if (to !== cursor) { cursor = to; Sound.tone(660, 660, 0.03, 0.02); } };
    Sound.tone(250, 500, 0.1, 0.04);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 12), h / (H + 12)) * 4) / 4),
      update(dt) {
        if (Input.hit('cancel')) { leave(); return; }
        if (Input.hit('action')) { primary(); return; }
        if (Input.hit('fire')) { if (spare()) put(spare()); else leave(); return; }
        const by = { left: -1, up: -1, right: 1, down: 1 }[Input.direction()];
        if (!by) { held = 0; return; }
        const before = held; held += dt;
        if (before === 0 || held > 0.35 && Math.floor(before / 0.09) !== Math.floor(held / 0.09)) go(by);
      },
      wheel(by) { go(Math.sign(by)); },
      pointer(type, x, y) {
        if (type !== 'down' || !corner) return;
        x -= corner[0]; y -= corner[1];
        if (x < 0 || y < 0 || x >= W || y >= H) { leave(); return; }
        const spot = spots.find(s => x >= s.x - 2 && x < s.x + s.w + 2 && y >= s.y - 3 && y < s.y + s.h + 3);
        if (spot) spot.act();
      },
      draw(g, gw, gh) {
        const x = Math.floor((gw - W) / 2), y = Math.floor((gh - H) / 2), all = list(), id = all[cursor]; corner = [x, y]; spots = [];
        r(g, 'rgba(6,6,18,.75)', 0, 0, gw, gh); r(g, INK, x - 2, y - 2, W + 4, H + 4); r(g, PAPER, x, y, W, H);
        Font.draw(g, (who === me() ? 'YOUR' : Cast[who].initials + '\'S') + ' GAMES', x + W / 2, y + 8, BLUE, 2, 0.5);
        // the shelf itself, with a gap for each one that's somewhere else
        r(g, '#8a5a34', x + 8, y + ROW - 8, W - 16, 38); r(g, '#3e2618', x + 11, y + ROW - 5, W - 22, 30); r(g, '#5a3a24', x + 11, y + ROW - 5, W - 22, 2);
        const fit = Math.floor((W - 28) / 9), from = Math.max(0, Math.min(cursor - (fit >> 1), all.length - fit));
        all.slice(from, from + fit).forEach((it, k) => {
          const n = from + k, sx = x + 14 + k * 9, up = n === cursor ? 4 : 0;
          if (here(it)) edge(g, it, sx, y + ROW + 1 - up, EDGE); else { r(g, '#6a4830', sx, y + ROW + 1, 7, 1); r(g, '#6a4830', sx, y + ROW + 1, 1, EDGE); r(g, '#6a4830', sx + 6, y + ROW + 1, 1, EDGE); }
          if (n === cursor) { r(g, '#ffcf5a', sx, y + ROW + 27, 7, 2); }
          spots.push({ x: sx - x, y: ROW - 3, w: 7, h: EDGE + 4, act: () => { if (cursor === n) primary(); else go(n - cursor); } });
        });
        if (id) {
          front(g, id, x + 12, y + 22); if (!here(id)) r(g, 'rgba(244,241,228,.6)', x + 12, y + 22, 72, 84);
          const it = get(id), left = x + 94; let top = y + 26;
          for (const l of Font.wrap(title(id), (W - 104) / 2)) { Font.draw(g, l, left, top, INK, 2); top += 13; }
          Font.draw(g, it.since + ', FOR THE ' + Consoles[it.console].name, left, top + 1, GRAY); top += 14;
          for (const l of Font.wrap(art(id).says, W - 104)) { Font.draw(g, l, left, top, INK); top += 8; }
          if (it.owner !== who) { Font.draw(g, 'IT BELONGS TO ' + it.owner.toUpperCase() + '.', left, top + 4, '#c03a4a'); top += 10; }
          if (!here(id)) Font.draw(g, where(id) + '.', left, top + 4, '#c03a4a');
        }
        // what the buttons do
        const buttons = [id && (here(id) || mine(id)) && ['action', here(id) ? 'TAKE IT' : 'PUT IT BACK', '#c8c4d8', primary], spare() && ['fire', 'PUT BACK ' + title(spare()), '#ff9a8a', () => put(spare())]].filter(Boolean);
        const sizes = buttons.map(([name, text]) => Font.width(text) + (Input.touch ? 10 : Font.width(Input.name(name)) + 16)); let bx = x + Math.round((W - sizes.reduce((a, b) => a + b + 6, -6)) / 2);
        buttons.forEach(([name, text, color, act], n) => {
          const key = Input.touch ? 0 : Font.width(Input.name(name)) + 6; r(g, INK, bx, y + H - 21, sizes[n], 13);
          if (key) { r(g, color, bx + 2, y + H - 19, key - 2, 9); Font.draw(g, Input.name(name), bx + 4, y + H - 17, INK); }
          Font.draw(g, text, bx + key + 5, y + H - 17, PAPER); spots.push({ x: bx - x, y: H - 21, w: sizes[n], h: 13, act }); bx += sizes[n] + 6;
        });
      },
    });
  }
  return { get, title, where, shelf, inside, carried, move, small, front, edge, browse, art };
})();
