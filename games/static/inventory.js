'use strict';
// What the player has: mementos, which stand on the shelf in the bedroom too (places/home.js), and any cartridges they're carrying (cartridges.js).
//
//   Mementos['its-id'] = { name, from, says, colors, picture }   what there is to find. says fits in two lines. picture is 8 x 8, a dot is clear, a letter is one of the colors
//   Inventory.add(id, page)    keeps one. page: optional, anything worth remembering about this one. finding another adds its page to the first
//   Inventory.any(), all(), has(id), pages(id)    only about mementos. all: the ids, oldest first
//   Inventory.empty            is there nothing in the bag at all?
//   Inventory.hand             the cartridge in the player's hand, or null. set it to hold one. the second button puts it wherever they are, see second() in place.js
//   Inventory.drawHand(g, x, y)    that one, in its place under the bag
//   Inventory.icon(g, x, y)    the bag, as { x, y, w, h } to tap, or null while there's nothing in it
//   Inventory.open(mementos)   look inside, and choose what to hold. mementos: true for only those
// What's been found by this year comes from today.js, which saves it.
const Mementos = {};

const Inventory = (() => {
  let bump = 0;                                      // when something last went in
  const kept = () => Today.world.you.kept, find = id => kept().find(k => k.id === id), shown = () => kept().filter(k => Mementos[k.id]);
  const empty = () => !shown().length && !Cartridges.carried().length, hold = id => Save.write('hand', id);
  const hand = () => { const id = Save.read('hand'); return Cartridges.carried().includes(id) ? id : null; };      // not in a year when it's somewhere else
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  const add = (id, page) => Today.did({ did: 'keep', id, page });
  function picture(g, id, x, y, size = 1) {
    const it = Mementos[id];
    it.picture.split('/').forEach((line, j) => { for (let i = 0; i < 8; i++) if (line[i] !== '.') r(g, it.colors[line[i]], x + i * size, y + j * size, size, size); });
  }
  function icon(g, x, y) {
    if (empty()) return null;
    const jump = Math.max(0, 1 - (performance.now() - bump) / 400), top = y - Math.round(Math.sin(jump * Math.PI) * 5);
    r(g, '#101018', x, top, 20, 20); r(g, '#101018', x + 5, top - 3, 10, 4);
    r(g, '#e0a860', x + 6, top - 2, 8, 2); r(g, '#101018', x + 8, top, 4, 1);          // the handle
    r(g, '#c8843c', x + 1, top + 1, 18, 18); r(g, '#e0a860', x + 1, top + 1, 18, 7); r(g, '#8a5424', x + 1, top + 8, 18, 1); r(g, '#8a5424', x + 1, top + 17, 18, 2);
    r(g, '#ffe08a', x + 8, top + 6, 4, 5); r(g, '#8a5424', x + 9, top + 8, 2, 2);
    return { x: x - 3, y: y - 6, w: 26, h: 29 };
  }

  function drawHand(g, x, y) {
    const id = hand(); if (!id) return;
    r(g, '#101018', x, y, 20, 20); r(g, '#ffcf5a', x + 1, y + 1, 18, 18); r(g, '#fff0c0', x + 2, y + 2, 16, 16); Cartridges.small(g, id, x + 3, y + 3);
  }

  // Everything in it, with the cartridges first. Choosing one of those puts it in the player's hand, or back in the bag. mementos: only those
  function open(mementos = false) {
    const W = 200, H = 150, SHOW = 3, ROW = 34, TOP = 32, list = [...(mementos ? [] : Cartridges.carried()).map(id => ({ cartridge: id })), ...shown()], last = Math.max(0, list.length - SHOW);
    let cursor = 0, top = 0, corner = null;
    const leave = () => { Sound.tone(500, 250, 0.1, 0.04); Engine.pop(); };
    const go = by => { const to = Math.max(0, Math.min(list.length - 1, cursor + by)); if (to === cursor) return; cursor = to; top = Math.max(cursor - SHOW + 1, Math.min(cursor, top)); Sound.tone(660, 660, 0.03, 0.02); };
    function choose() {
      const { cartridge } = list[cursor] || {};
      if (cartridge) { hold(hand() === cartridge ? null : cartridge); bump = performance.now(); Sound.tone(260, 520, 0.12, 0.05); Engine.pop(); } else leave();
    }
    Sound.tone(250, 500, 0.1, 0.04);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / 220, h / 170) * 2) / 2),
      update() {
        if (Input.hit('cancel') || Input.hit('fire')) leave(); else if (Input.hit('action')) choose();
        else if (Input.hit('up') || Input.hit('left')) go(-1); else if (Input.hit('down') || Input.hit('right')) go(1);
      },
      wheel(by) { go(Math.sign(by)); },
      pointer(type, x, y) {
        if (type !== 'down' || !corner) return;
        x -= corner[0]; y -= corner[1];
        const n = Math.floor((y - TOP + 3) / ROW), it = list[top + n], more = x >= W - 24 && list.length > SHOW;
        if (more && y >= TOP - 14 && y < TOP) go(top - cursor - 1); else if (more && y >= TOP + SHOW * ROW - 6 && y < H) go(top + SHOW - cursor);      // the arrows
        else if (x < 0 || x >= W || n < 0 || n >= SHOW || !it || !it.cartridge) leave(); else { cursor = top + n; choose(); }
      },
      draw(g, gw, gh) {
        const x = Math.floor((gw - W) / 2), y = Math.floor((gh - H) / 2), games = list.some(it => it.cartridge); corner = [x, y];
        r(g, 'rgba(6,6,18,.75)', 0, 0, gw, gh);
        r(g, '#101018', x - 2, y - 2, W + 4, H + 4); r(g, '#8a5424', x, y, W, H); r(g, '#f4ecd8', x + 4, y + 4, W - 8, H - 8);
        Font.draw(g, games ? 'YOUR BAG' : 'YOUR MEMENTOS', x + W / 2, y + 12, '#4a3424', 2, 0.5);
        list.slice(top, top + SHOW).forEach(({ id, pages, cartridge }, n) => {
          const at = y + TOP + n * ROW, it = cartridge ? { name: Cartridges.title(cartridge), from: (Cartridges.get(cartridge).owner === Save.me ? 'YOUR' : Cartridges.get(cartridge).owner.toUpperCase() + '\'S') + ' ' + Consoles[Cartridges.get(cartridge).console].name + ' GAME' } : Mementos[id];
          const says = Font.wrap(cartridge ? (hand() === cartridge ? 'IN YOUR HAND.' : '') : pages.length > 1 ? 'WRITTEN ' + pages.length + ' TIMES' : it.says, W - 56), up = says.length > 1 ? 3 : 0;
          if ((games || list.length > SHOW) && top + n === cursor) r(g, '#ffdf9a', x + 9, at - 3, W - 18, ROW);
          r(g, '#20283a', x + 14, at, 28, 28); if (cartridge) Cartridges.small(g, cartridge, x + 21, at + 7); else picture(g, id, x + 16, at + 2, 3);
          Font.draw(g, it.name, x + 50, at + 3 - up, '#20283a');
          Font.draw(g, it.from, x + 50, at + 12 - up, '#8a7c68');
          says.forEach((line, j) => Font.draw(g, line, x + 50, at + 21 - up + j * 7, cartridge ? '#c03a4a' : '#8a7c68'));
        });
        for (let i = 0; i < 4; i++) { if (top > 0) r(g, '#8a5424', x + W - 16 - i, y + TOP - 11 + i, 1 + i * 2, 1); if (top < last) r(g, '#8a5424', x + W - 16 - i, y + H - 10 - i, 1 + i * 2, 1); }
        const { cartridge } = list[cursor] || {}, does = cartridge && hand() === cartridge ? 'LET GO OF IT' : 'HOLD IT';
        Font.draw(g, cartridge ? (Input.touch ? 'TAP A GAME TO HOLD IT.' : Input.name('action') + ' TO ' + does + ', ' + Input.name('fire') + ' WHEN DONE') : 'THEY LOOK GOOD ON YOUR BEDROOM SHELF.', x + W / 2, y + H - 13, '#8a7c68', 1, 0.5);
      },
    });
  }
  return {
    get empty() { return empty(); }, get hand() { return hand(); }, set hand(id) { hold(id); }, drawHand,
    add, any: () => shown().length > 0, all: () => shown().map(k => k.id), has: id => !!find(id), pages: id => (find(id) || { pages: [] }).pages, picture, icon, open, landed: () => { bump = performance.now(); },
  };
})();
