'use strict';
// What the player has kept. Mementos stand on the shelf in the bedroom, see places/home.js.
//
//   Mementos['its-id'] = { name, from, says, colors, picture }   what there is to find. picture is 8 x 8, a dot is clear, a letter is one of the colors
//   Inventory.add(id, page)    keeps one. page: optional, anything worth remembering about this one. finding another adds its page to the first
//   Inventory.any(), all(), has(id), pages(id)    all: the ids, oldest first
//   Inventory.icon(g, x, y)    the bag, as { x, y, w, h } to tap, or null while there's nothing in it
//   Inventory.open()           look inside
// It's saved in the browser, where that's allowed.
const Mementos = {};

const Inventory = (() => {
  const KEY = 'static.inventory';
  let kept = [], bump = 0;                           // kept: [{ id, pages }]. bump: when something last went in
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) kept = saved.filter(k => k && typeof k.id === 'string').map(k => ({ id: k.id, pages: Array.isArray(k.pages) ? k.pages : [] }));
  } catch (e) { }
  const find = id => kept.find(k => k.id === id), shown = () => kept.filter(k => Mementos[k.id]);
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  function add(id, page) {
    let it = find(id);
    if (!it) kept.push(it = { id, pages: [] });
    if (page !== undefined) it.pages.push(page);
    try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { }
  }
  function picture(g, id, x, y, size = 1) {
    const it = Mementos[id];
    it.picture.split('/').forEach((line, j) => { for (let i = 0; i < 8; i++) if (line[i] !== '.') r(g, it.colors[line[i]], x + i * size, y + j * size, size, size); });
  }
  function icon(g, x, y) {
    if (!shown().length) return null;
    const jump = Math.max(0, 1 - (performance.now() - bump) / 400), top = y - Math.round(Math.sin(jump * Math.PI) * 5);
    r(g, '#101018', x, top, 20, 20); r(g, '#101018', x + 5, top - 3, 10, 4);
    r(g, '#e0a860', x + 6, top - 2, 8, 2); r(g, '#101018', x + 8, top, 4, 1);          // the handle
    r(g, '#c8843c', x + 1, top + 1, 18, 18); r(g, '#e0a860', x + 1, top + 1, 18, 7); r(g, '#8a5424', x + 1, top + 8, 18, 1); r(g, '#8a5424', x + 1, top + 17, 18, 2);
    r(g, '#ffe08a', x + 8, top + 6, 4, 5); r(g, '#8a5424', x + 9, top + 8, 2, 2);
    return { x: x - 3, y: y - 6, w: 26, h: 29 };
  }

  function open() {
    const leave = () => { Sound.tone(500, 250, 0.1, 0.04); Engine.pop(); };
    Sound.tone(250, 500, 0.1, 0.04);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / 220, h / 170) * 2) / 2),
      update() { if (Input.hit('action') || Input.hit('cancel') || Input.hit('bag')) leave(); },
      pointer(type) { if (type === 'down') leave(); },
      draw(g, W, H) {
        const w = 200, h = 150, x = Math.floor((W - w) / 2), y = Math.floor((H - h) / 2), list = shown();
        r(g, 'rgba(6,6,18,.75)', 0, 0, W, H);
        r(g, '#101018', x - 2, y - 2, w + 4, h + 4); r(g, '#8a5424', x, y, w, h); r(g, '#f4ecd8', x + 4, y + 4, w - 8, h - 8);
        Font.draw(g, 'YOUR MEMENTOS', W / 2, y + 12, '#4a3424', 2, 0.5);
        list.slice(0, 3).forEach(({ id, pages }, n) => {
          const it = Mementos[id], top = y + 32 + n * 34;
          r(g, '#20283a', x + 14, top, 28, 28); picture(g, id, x + 16, top + 2, 3);
          Font.draw(g, it.name, x + 50, top + 3, '#20283a');
          Font.draw(g, it.from, x + 50, top + 12, '#8a7c68');
          Font.draw(g, pages.length > 1 ? 'WRITTEN ' + pages.length + ' TIMES' : it.says, x + 50, top + 21, '#8a7c68');
        });
        Font.draw(g, 'THEY LOOK GOOD ON YOUR BEDROOM SHELF.', W / 2, y + h - 14, '#8a7c68', 1, 0.5);
      },
    });
  }
  return { add, any: () => shown().length > 0, all: () => shown().map(k => k.id), has: id => !!find(id), pages: id => (find(id) || { pages: [] }).pages, picture, icon, open, landed: () => { bump = performance.now(); } };
})();
