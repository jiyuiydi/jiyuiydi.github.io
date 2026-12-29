'use strict';
// Quarters: the main currency. An arcade cabinet takes one per play (cabinet.js), and some are lying around town.
// All of it is history, like everything else that lasts: who dropped one where, and when you picked it up or spent it (history.js, today.js). So how many you
// have, and which are still on the ground, depend on the year.
//   Quarters.count()        how many you have
//   Quarters.spend()        one goes in the slot. false: there wasn't one
//   Quarters.find(id)       picks that one up
//   Quarters.lying()        those on the ground, as [{ id, place, x, y }]
//   Quarters.draw(g)        the meter, in the corner. Quarters.coin(g, x, y) is one from the front, 7 x 7
//   Quarters.ground(g, x, y, time)   one on the ground, with a glint now and then
const Quarters = (() => {
  const EDGE = '#5a6074', SIDE = '#a8b0c0', FACE = '#dce2ec', SHINE = '#ffffff';
  const count = () => Today.world.you.quarters, lying = () => Object.entries(Today.world.quarters).map(([id, q]) => ({ id, ...q }));
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function spend() {
    if (!count()) return false;
    Today.did({ did: 'spend' });
    Sound.tone(1900, 1500, 0.06, 0.04); Sound.tone(900, 700, 0.18, 0.03);
    return true;
  }
  function find(id) {
    Today.did({ did: 'quarter', id });
    Sound.tone(1320, 1320, 0.08, 0.04); Sound.tone(1760, 1760, 0.35, 0.03);
  }
  function coin(g, x, y) {
    r(g, EDGE, x + 2, y, 3, 7); r(g, EDGE, x + 1, y + 1, 5, 5); r(g, EDGE, x, y + 2, 7, 3);
    r(g, FACE, x + 2, y + 1, 3, 5); r(g, FACE, x + 1, y + 2, 5, 3); r(g, SIDE, x + 3, y + 2, 2, 3); r(g, SHINE, x + 2, y + 1, 1, 2);
  }
  function draw(g) {
    const text = '' + count();
    r(g, 'rgba(16,16,24,.75)', 8, 8, Font.width(text) + 19, 13);
    coin(g, 11, 11); Font.draw(g, text, 22, 12, '#f4f1e4');
  }
  function ground(g, x, y, time) {
    r(g, EDGE, x - 3, y - 1, 7, 3); r(g, EDGE, x - 2, y - 2, 5, 5); r(g, FACE, x - 2, y - 1, 5, 2); r(g, SHINE, x - 1, y - 1, 2, 1);
    const t = time % 2.4;                            // it goes up a little, so it shows from behind things
    if (t > 0.6) return;
    const up = Math.round(y - 6 - t * 26), k = t < 0.15 || t > 0.45 ? 1 : 3;
    r(g, SHINE, x - k, up, k * 2 + 1, 1); r(g, SHINE, x, up - k, 1, k * 2 + 1);
  }
  return { count, spend, find, lying, draw, coin, ground };
})();
