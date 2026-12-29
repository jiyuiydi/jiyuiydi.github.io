'use strict';
// What year it is, and what that changes around town. The player's age goes by it too (characters.js). The calendar at home sets it (places/home.js). It isn't saved.
const Today = (() => {
  const FIRST = 1970, LAST = 2030;
  // The words on the arcade building, from each year on. A / starts a new line.
  const SIGNS = [
    [1970, 'PENNY/ARCADE'],                          // pinball and other machines, from before video games
    [1971, 'VIDEO/ARCADE'],                          // Computer Space, the first arcade video game that was sold
    [1980, 'ARCADE'],                                // Pac-Man. everyone knows what an arcade is now
    [1984, 'CLOTHING/STORE'],                        // after the crash of 1983
    [1991, 'SUPER/ARCADE'],                          // Street Fighter II brings the crowds back
    [1994, 'INTERNET/CAFE'],                         // the first ones open
    [1999, 'LAN/CENTER'],                            // StarCraft and Counter-Strike, on a row of PCs
    [2008, 'FOR/RENT'],                              // everyone has fast internet at home
    [2010, 'RETRO/ARCADE'],                          // the old cabinets come back, all you can play. Galloping Ghost opens near Chicago
    [2017, 'VR/ARCADE'],                             // headsets are too expensive for most homes
    [2020, 'CLOSED'],                                // the pandemic
    [2022, 'GAME/ARCHIVE'],                          // old PCs, consoles, cabinets, and homebrew, all there to be played. the MADE in Oakland reopens
    [2030, 'MAUSOLEUM'],
  ];
  let year = 1982;
  return {
    FIRST, LAST,
    get year() { return year; },
    set year(y) { year = Math.max(FIRST, Math.min(LAST, y)); },
    sign: () => SIGNS.filter(([from]) => from <= year).pop()[1],
  };
})();
