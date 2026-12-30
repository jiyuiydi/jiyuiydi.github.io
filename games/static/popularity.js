'use strict';
// How popular each game is, year by year. It isn't measured from anything that happens here. It says how things went in the real world, and the people in
// town follow it when they pick a machine (choose() in people.js).
//
//   popularity: [[year, how much], ...]   in a game's art.js, or in stock.js for a machine without a game yet. it goes in a straight line from one
//                                         year to the next, and stays the same before the first and after the last
//   Popularity.of(curve, year)            how much it is that year
//   genre: 'PUZZLE'                       next to it, one of GENRES
//   Popularity.interest(who, genre)       how much someone likes games of that genre. who: { look, adult }. their own taste is around 1, and never changes,
//                                         but grown-ups only keep part of it, more for some genres than others
//
// 0.3 is a game nobody has heard of, which is what each one is until the real one comes out. 3 is one that people still like, 10 is a hit, and a craze is
// more than that. Only how they compare matters. It's for the game, not for each machine: with more machines, its players spread out over them.
// The years are from the real games. How high they go is a judgment, and after 2026 it's a guess. dev-assets/show-popularity.js draws them all.
const Popularity = (() => {
  // Every genre, with how much of their interest in it people keep when they grow up. The design doc's list of real games has finer ones, given after each
  const GENRES = {
    PUZZLE: 1,
    SIMULATION: 1,                                   // city builder
    ADVENTURE: 0.9,                                  // text adventure
    STRATEGY: 0.8,                                   // real-time strategy
    ROGUELIKE: 0.8,
    SPORTS: 0.8,
    MAZE: 0.7,
    RACING: 0.6,
    RPG: 0.6,                                        // action RPG
    SHOOTER: 0.5,                                    // first-person shooter, rail shooter, light gun, space combat, run and gun
    ACTION: 0.4,                                     // action-adventure, beat 'em up, stealth, survival horror, rhythm, vehicle combat
    FIGHTING: 0.35,
    PLATFORMER: 0.3,                                 // puzzle platformer
  };
  const SPREAD = 0.35, LEAST = 0.1;                  // SPREAD: how much tastes differ, as a standard deviation
  function of(curve, year) {
    const n = curve.findIndex(([y]) => y > year);
    if (n < 0) return curve[curve.length - 1][1];
    if (!n) return curve[0][1];
    const [[y0, a], [y1, b]] = [curve[n - 1], curve[n]];
    return a + (b - a) * (year - y0) / (y1 - y0);
  }
  const tastes = {};
  function taste(initials, genre) {                  // nothing is known about anyone's, so they're normally distributed
    const key = initials + ' ' + genre;
    if (!(key in tastes)) tastes[key] = Math.max(LEAST, 1 + SPREAD * Math.sqrt(-2 * Math.log(1 - Scores.luck(key))) * Math.cos(2 * Math.PI * Scores.luck(key + '?')));
    return tastes[key];
  }
  const interest = (who, genre) => taste(who.look.initials, genre) * (who.adult ? GENRES[genre] : 1);
  return { GENRES, of, interest };
})();
