'use strict';
// What year it is, the world as it is then, and what the player has done. The calendar at home sets the year (places/home.js).
//
//   Today.year                the year. setting it goes there, forward or back
//   Today.world               everything that's true then, from history.js. only for looking at: it's made new after every change
//   Today.did({ did, ... })   the player does something, this year. see DEEDS in history.js
//   Today.deeds()             all of it, in the order of the years, later ones too. for the journal (journal.js)
//   Today.reset(year)         a new game: nothing done yet, and it's that year (story.js)
//   Today.watch(f)            f is called after every change
// In a year before the player did something, it hasn't happened yet. Going forward again brings it back.
// The year and the deeds are saved in the browser, where that's allowed. Nothing else about the world is: it follows from them.
const Today = (() => {
  const KEY = 'static.history', START = 1982, { FIRST, LAST, DEEDS, ONCE } = History, watchers = [];
  const within = y => Math.max(FIRST, Math.min(LAST, Math.round(y))), read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  let year = START, deeds = [], world = null;

  const good = d => d && Object.keys(DEEDS).includes(d.did) && d.year >= FIRST && d.year <= LAST && (!['keep', 'score', 'guess', 'quarter'].includes(d.did) || typeof d.id === 'string') && (d.did !== 'score' || d.score > 0);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ year, deeds })); } catch (e) { } };
  const saved = read(KEY);
  if (saved) {
    if (Number.isFinite(saved.year)) year = within(saved.year);
    if (Array.isArray(saved.deeds)) deeds = saved.deeds.filter(good);
  } else {                                           // from before there were dates, when it was always 1982
    let met = false; try { met = localStorage.getItem('static.goat') === 'met'; } catch (e) { }
    if (met) deeds.push({ did: 'goat' });
    for (const k of [read('static.inventory')].flat()) if (k) for (const page of Array.isArray(k.pages) && k.pages.length ? k.pages : [undefined]) deeds.push({ did: 'keep', id: k.id, page });
    for (const [id, was] of Object.entries((read('static.scores') || {}).mine || {})) deeds.push({ did: 'score', id, score: Math.max(0, ...[was].flat().map(e => e && e.score).filter(Number.isFinite)) });
    deeds = deeds.map(d => ({ ...d, year: START })).filter(good);
    if (deeds.length) save();
  }

  function change() { world = History.at(year, deeds); save(); watchers.forEach(f => f()); }
  function did(deed) {
    const same = d => d.did === deed.did && d.id === deed.id;
    if (ONCE.includes(deed.did)) {
      if (deeds.some(d => same(d) && d.year <= year)) return;
      deeds = deeds.filter(d => !same(d));           // it happened sooner, so it doesn't happen later
    }
    if (deed.did === 'score') deeds = deeds.filter(d => !(same(d) && d.year === year && d.score <= deed.score));      // only the best of each year
    deeds.push({ ...deed, year });
    change();
  }
  world = History.at(year, deeds);
  return {
    FIRST, LAST, did,
    get year() { return year; },
    set year(y) { y = within(y); if (y !== year) { year = y; change(); } },
    get world() { return world; },
    get grown() { return year - world.you.born >= 18; },
    reset(y) { year = within(y); deeds = []; change(); },
    deeds: () => History.inOrder(deeds),
    watch: f => { watchers.push(f); },
  };
})();
