'use strict';
// The cast: the people in town whose stories have been written, or are going to be. The player is always one of them. The others live their own lives in
// town (people.js) on the same timeline (history.js), and are who they are whether or not anyone is playing them. Everyone else in town is an extra.
//
//   Cast[id] = { initials, born, look, house, skill, ways }
//     look    { skin, shirt, pants, shorts }, the first three by name from the colors in characters.js. shorts: only as a child. nobody else in town has the same
//             shirt. a new game can start in other colors, for that saved game only (title.js)
//     house   where they live, in Houses, or null for upstairs from the arcade (places/loft.js)
//     skill   how good they are at games, 0 to 1. it decides their high scores (scores.js)
//     ways    what they tend to do when nobody is playing them:
//       out     how likely they are to go where the games are, rather than anywhere else. an extra kid is 0.5
//       home    and otherwise, how likely they are to go home, rather than run around, or to work once they've grown up. an extra kid is 0.35
//       plays   how much more than others they like a game, as { game: times }
//       nerve   how much suspense gets to them, 0.5 to 1.3
//       calm    how much it takes to make them cheer, 0.1 to 0.6
//       with    who they'd rather be around, by id
// How their story opens is in story.js, by the same ids.
// Real people's stories are behind some of these. Only what they've agreed to goes in, and nothing that would say who they are.
// KOF is made up, and as old as Kevin Flynn, from Tron. For now most of everyone's ways are made up too.
const Cast = {
  rat: { initials: 'RAT', born: 1975, look: { skin: 'WALNUT', shirt: 'PURPLE', pants: 'JEANS', shorts: true }, house: 0, skill: 0.55, ways: { out: 0.9, home: 0.1, plays: { 'manga-man': 1.5, vague: 1.5, breadline: 1.5 }, nerve: 0.9, calm: 0.15, with: ['gln', 'ckh'] } },
  kof: { initials: 'KOF', born: 1949, look: { skin: 'OAK', shirt: 'RED', pants: 'JEANS', shorts: true }, house: null, skill: 0.4, ways: { out: 0.75, home: 0.2, plays: { vague: 2, breadline: 2 }, nerve: 0.9, calm: 0.2, with: [] } },
  ckh: { initials: 'CKH', born: 1983, look: { skin: 'BIRCH', shirt: 'CHARCOAL', pants: 'BROWN', shorts: true }, house: 1, skill: 0.35, ways: { out: 0.45, home: 0.5, plays: { 'manga-man': 3 }, nerve: 1.2, calm: 0.12, with: ['gln'] } },
  gln: { initials: 'GLN', born: 1982, look: { skin: 'CHERRY', shirt: 'FOREST', pants: 'GRAY', shorts: false }, house: 2, skill: 0.45, ways: { out: 0.55, home: 0.45, plays: { 'start-crap': 3 }, nerve: 0.7, calm: 0.3, with: ['ckh'] } },
};

const UPSTAIRS = 18;                                 // the tile on the main street with the door to the place over the arcade
// The houses on the residential street, from the left. x: where one starts. door: the tile its door is on
const Houses = [
  { x: 2, door: 4, floors: 1, wall: '#ead9b0', side: '#c2ab82', roof: '#a5483c', line: '#873a34' },
  { x: 11, door: 13, floors: 2, wall: '#a9c4d6', side: '#7f9bb0', roof: '#5b6485', line: '#474e6e' },
  { x: 20, door: 22, floors: 1, wall: '#d8b0a8', side: '#b08880', roof: '#5f7a5a', line: '#4c6448' },
];
