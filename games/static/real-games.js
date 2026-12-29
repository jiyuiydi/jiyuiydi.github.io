'use strict';
// The real games that Static's games could be making you think of, from the design doc's list. Each is { title, year, platform }.
// To add one, put it here under its platform. Dialogs show them from A to Z.
const RealGames = Object.entries({
  'Arcade': [
    [1971, 'Computer Space'], [1972, 'Pong'], [1978, 'Space Invaders'], [1979, 'Asteroids'], [1980, 'Pac-Man'],
    [1980, 'Missile Command'], [1981, 'Donkey Kong'], [1981, 'Galaga'], [1981, 'Defender'], [1981, 'Frogger'],
  ],
  'Magnavox Odyssey': [
    [1972, 'Table Tennis'], [1972, 'Tennis'], [1972, 'Hockey'], [1972, 'Football'], [1972, 'Shooting Gallery'],
  ],
  'Atari 2600': [
    [1977, 'Combat'], [1980, 'Adventure'], [1980, 'Space Invaders'], [1981, 'Asteroids'], [1981, 'Missile Command'],
    [1982, 'Pitfall!'], [1982, 'Pac-Man'], [1982, 'E.T. the Extra-Terrestrial'], [1982, 'River Raid'], [1982, "Yars' Revenge"],
  ],
  'Intellivision': [
    [1980, 'Major League Baseball'], [1980, 'NFL Football'], [1981, 'Astrosmash'], [1981, 'Utopia'], [1981, 'Snafu'],
    [1982, 'Advanced Dungeons & Dragons'], [1982, 'Night Stalker'], [1982, 'Shark! Shark!'], [1982, "Lock 'n' Chase"], [1983, 'BurgerTime'],
  ],
  'PC': [
    [1980, 'Zork I'], [1980, 'Rogue'], [1981, 'Ultima'], [1983, 'Lode Runner'], [1984, "King's Quest"],
    [1987, 'Maniac Mansion'], [1989, 'SimCity'], [1989, 'Prince of Persia'], [1990, 'The Secret of Monkey Island'], [1990, 'Wing Commander'],
    [1991, 'Civilization'], [1992, 'Wolfenstein 3D'], [1993, 'Myst'], [1993, 'Doom'], [1998, 'StarCraft'],
  ],
  'NES': [
    [1985, 'Super Mario Bros.'], [1986, 'The Legend of Zelda'], [1986, 'Metroid'], [1986, 'Castlevania'], [1986, 'Dragon Quest'],
    [1987, 'Final Fantasy'], [1987, 'Punch-Out!!'], [1987, 'Contra'], [1988, 'Mega Man 2'], [1988, 'Super Mario Bros. 3'],
  ],
  'Sega Master System': [
    [1986, 'Snail Maze'], [1986, 'Hang-On'], [1986, 'Safari Hunt'], [1986, 'Fantasy Zone'], [1986, 'Alex Kidd in Miracle World'],
    [1987, 'Phantasy Star'], [1987, 'Out Run'], [1987, 'Zillion'], [1988, 'Shinobi'], [1988, 'Double Dragon'],
  ],
  'Game Boy': [
    [1989, 'Tetris'], [1989, 'Super Mario Land'], [1989, 'The Final Fantasy Legend'], [1990, 'Dr. Mario'], [1991, 'Metroid II: Return of Samus'],
    [1992, "Kirby's Dream Land"], [1992, 'Super Mario Land 2: 6 Golden Coins'], [1993, "The Legend of Zelda: Link's Awakening"], [1994, 'Wario Land'], [1996, 'Pokémon Red and Green'],
  ],
  'Sega Genesis': [
    [1988, 'Altered Beast'], [1990, 'John Madden Football'], [1991, 'Sonic the Hedgehog'], [1992, 'Sonic the Hedgehog 2'], [1992, 'Streets of Rage 2'],
    [1992, 'Ecco the Dolphin'], [1993, 'Gunstar Heroes'], [1993, 'Phantasy Star IV'], [1993, 'Mortal Kombat'], [1993, 'Shinobi III'],
  ],
  'SNES': [
    [1990, 'Super Mario World'], [1990, 'F-Zero'], [1991, 'The Legend of Zelda: A Link to the Past'], [1992, 'Street Fighter II'], [1992, 'Super Mario Kart'],
    [1994, 'Super Metroid'], [1994, 'Donkey Kong Country'], [1994, 'Final Fantasy VI'], [1994, 'EarthBound'], [1995, 'Chrono Trigger'],
  ],
  'Sega Saturn': [
    [1994, 'Virtua Fighter'], [1995, 'Daytona USA'], [1995, 'Panzer Dragoon'], [1995, 'Sega Rally Championship'], [1995, 'Virtua Fighter 2'],
    [1996, 'Nights into Dreams'], [1996, 'Guardian Heroes'], [1996, 'Dragon Force'], [1998, 'Panzer Dragoon Saga'], [1998, 'Radiant Silvergun'],
  ],
  'PlayStation': [
    [1994, 'Ridge Racer'], [1996, 'Crash Bandicoot'], [1996, 'Resident Evil'], [1996, 'Tomb Raider'], [1996, 'PaRappa the Rapper'],
    [1997, 'Final Fantasy VII'], [1997, 'Gran Turismo'], [1997, 'Castlevania: Symphony of the Night'], [1998, 'Metal Gear Solid'], [1999, "Tony Hawk's Pro Skater"],
  ],
  'Nintendo 64': [
    [1996, 'Super Mario 64'], [1996, 'Mario Kart 64'], [1996, 'Wave Race 64'], [1997, 'Star Fox 64'], [1997, 'GoldenEye 007'],
    [1998, 'Banjo-Kazooie'], [1998, 'The Legend of Zelda: Ocarina of Time'], [1999, 'Super Smash Bros.'], [2000, 'Perfect Dark'], [2000, "The Legend of Zelda: Majora's Mask"],
  ],
}).flatMap(([platform, list]) => list.map(([year, title]) => ({ title, year, platform })));
