'use strict';
// What year it is, the world as it is then, and what the player has done. The calendar at home sets the year (places/home.js).
//
//   Today.year                the year. setting it goes there, forward or back
//   Today.next                the year the arcade gets its next sign, or undefined after the last one. sleeping goes there
//   Today.world               everything that's true then, from history.js. only for looking at: it's made new after every change
//   Today.did({ did, ... })   the player does something, this year. see DEEDS in history.js
//   Today.deeds()             all of it, in the order of the years, later ones too. for the journal (journal.js)
//   Today.begin(year)         a new game: nothing done yet, and it's that year (story.js)
//   Today.watch(f)            f is called after every change
// In a year before the player did something, it hasn't happened yet. Going forward again brings it back.
//   Today.age(id)             how old that one of the cast is this year. the player, if it doesn't say who. below 0: not born yet
//   Today.grown(id)           are they old enough to look like a grown-up?
//   Today.around(id)          are they old enough to be out in town, and on the high scores?
//   Today.knew()              was the player old enough to have known the arcade before it was what it is now?
// The year and the deeds are saved (save.js). Nothing else about the world is: it follows from them.
const Today = (() => {
  const GROWN = 15, AROUND = 4, START = 1982, { FIRST, LAST, DEEDS, ONCE } = History, watchers = [];
  const within = y => Math.max(FIRST, Math.min(LAST, Math.round(y)));
  let year = START, deeds = [], world = null;

  const good = d => d && Object.keys(DEEDS).includes(d.did) && d.year >= FIRST && d.year <= LAST && (!['keep', 'score', 'guess', 'quarter', 'cartridge', 'lend', 'borrow'].includes(d.did) || typeof d.id === 'string') && (d.did !== 'cartridge' || ['shelf', 'console', 'bag'].includes(d.place) && typeof d.at === 'string') && (d.did !== 'lend' || typeof d.to === 'string' && typeof d.game === 'string' && d.pay > 0) && (d.did !== 'score' || d.score > 0);
  function load() {                                  // whoever's game it is now (save.js)
    const saved = Save.read('history') || {};
    year = Number.isFinite(saved.year) ? within(saved.year) : START;
    deeds = Array.isArray(saved.deeds) ? saved.deeds.filter(good) : [];
    world = History.at(year, deeds, Save.me);
  }

  const tell = () => watchers.forEach(f => f());
  function change() { Save.write('history', { year, deeds }); world = History.at(year, deeds, Save.me); tell(); }
  function did(deed) {
    const same = d => d.did === deed.did && d.id === deed.id;
    if (ONCE.includes(deed.did)) {
      if (deeds.some(d => same(d) && d.year <= year)) return;
      deeds = deeds.filter(d => !same(d));           // it happened sooner, so it doesn't happen later
    }
    if (deed.did === 'score') deeds = deeds.filter(d => !(same(d) && d.year === year && d.score <= deed.score));      // only the best of each year
    if (deed.did === 'lend') deeds = deeds.filter(d => !(same(d) && d.to === deed.to));      // everyone borrows a game once, so it happened now instead of later
    if (deed.did === 'cartridge') deeds = deeds.filter(d => !(same(d) && d.year === year));      // only where it was in the end, each year
    deeds.push({ ...deed, year });
    change();
  }
  const age = (id = Save.me) => year - world.cast[id].born;
  load();
  Save.watch(() => { load(); tell(); });
  return {
    FIRST, LAST, did,
    get year() { return year; },
    set year(y) { y = within(y); if (y !== year) { year = y; change(); } },
    get next() { return History.eras.find(y => y > year); },
    get world() { return world; },
    GROWN, age, grown: id => age(id) >= GROWN, around: id => age(id) >= AROUND, knew: () => world.buildings.arcade.since - world.you.born >= AROUND,
    begin(y) { year = within(y); deeds = []; change(); },
    deeds: () => History.inOrder(deeds),
    watch: f => { watchers.push(f); },
  };
})();
