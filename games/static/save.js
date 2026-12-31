'use strict';
// Saved games, in the browser, where that's allowed. Each of the cast has their own. Where it isn't allowed, they last until the page is closed.
//
//   Save.me                  whose game this is, an id from cast.js. until someone is picked it's whoever was played last, or else the first
//   Save.last()              whoever was played last, or null if nobody has been
//   Save.has(id)             has their story been started?
//   Save.peek(id, key)       something from anyone's game
//   Save.read(key), Save.write(key, value)    from and to the game of Save.me. null: nothing there
//   Save.use(id, fresh)      now it's this one's. fresh: from the beginning, and what was there is erased
//   Save.common(key), Save.common(key, value)    something that's the same for everyone who plays here, such as the settings
//   Save.watch(f)            f is called when it's someone else's, or a fresh one, for whatever keeps a copy of what it reads
const Save = (() => {
  const KEYS = ['history', 'pixels', 'thoughts', 'look', 'letters', 'hand', 'starts', 'brain', 'start-crap', 'rewards', 'farthest', 'manga-man'], kept = {}, watchers = [], name = (id, key) => 'static.' + id + '.' + key;      // kept: what's been written since the page opened
  const known = id => Object.keys(Cast).includes(id);
  const get = key => {
    if (key in kept) return kept[key];
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  };
  const set = (key, value) => { kept[key] = value; try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch (e) { } };

  // From when there was one game for everybody. It's the arcade rat's now, since that's how every story went
  function adopt() {
    const old = key => get('static.' + key), id = 'rat';
    let history = old('history');
    if (!history) {                                  // from before there were dates, when it was always 1982
      const deeds = [];
      try { if (localStorage.getItem('static.goat') === 'met') deeds.push({ did: 'goat' }); } catch (e) { }
      for (const k of [old('inventory')].flat()) if (k) for (const page of Array.isArray(k.pages) && k.pages.length ? k.pages : [undefined]) deeds.push({ did: 'keep', id: k.id, page });
      for (const [game, it] of Object.entries((old('scores') || {}).mine || {})) deeds.push({ did: 'score', id: game, score: Math.max(0, ...[it].flat().map(e => e && e.score).filter(Number.isFinite)) });
      if (deeds.length || old('pixels') || old('thoughts')) history = { year: 1982, deeds: deeds.map(d => ({ ...d, year: 1982 })) };
    }
    if (!history) return;
    set(name(id, 'history'), history);
    for (const key of ['pixels', 'thoughts']) if (old(key) !== null) set(name(id, key), old(key));
    set('static.last', id);
    for (const key of ['history', 'pixels', 'thoughts', 'scores', 'goat', 'inventory', 'story']) set('static.' + key, null);
  }
  if (!known(get('static.last'))) adopt();

  const last = () => (known(get('static.last')) ? get('static.last') : null);
  let me = last() || Object.keys(Cast)[0];
  function use(id, fresh) {
    me = id;
    if (fresh) for (const key of KEYS) set(name(id, key), null);
    set('static.last', id);
    watchers.forEach(f => f());
  }
  const peek = (id, key) => get(name(id, key));
  const common = (key, ...value) => (value.length ? set('static.' + key, value[0]) : get('static.' + key));
  return { common, get me() { return me; }, last, peek, has: id => peek(id, 'history') !== null, read: key => peek(me, key), write: (key, value) => set(name(me, key), value), use, watch: f => { watchers.push(f); } };
})();
