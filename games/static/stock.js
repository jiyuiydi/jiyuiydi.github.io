'use strict';
// Every machine that can be moved from place to place, by its id in history.js. Where each one is comes from there.
//   Stock[id]     { name, game }          one of Games, or { name, art, look, genre, popularity } without a game yet. desk: it's a PC on a desk
//   Stock.in(room, cabinets, desks, off)  the machines in a room now, ready for Stations(). each goes to the next free spot of its kind: { x, y, dir }
//                                         off: they're unplugged, and there's only something to say about them, but you can still guess what they remind you of
// Those without a game yet do have high scores: scores is [badge color, the top one, whose it is if not the usual kid's]
const Stock = {
  'start-crap': { name: 'START CRAP', game: 'start-crap' },
  'manga-man': { name: 'MANGA MAN', game: 'manga-man' },
  vague: { name: 'VAGUE', game: 'vague' },
  breadline: { name: 'BREADLINE', game: 'breadline' },
  'pavement-puncher': { name: 'PAVEMENT PUNCHER', game: 'pavement-puncher' },
  'pavement-puncher-2': { name: 'PAVEMENT PUNCHER', game: 'pavement-puncher' },
  'pavement-puncher-3': { name: 'PAVEMENT PUNCHER', game: 'pavement-puncher' },
  'pavement-puncher-4': { name: 'PAVEMENT PUNCHER', game: 'pavement-puncher' },
  orange: { name: 'THE ORANGE ONE', art: Machine.blank('#b85424', '#80381a', '#f08040', '#fff3c4', 1), scores: ['#f08040', 31900, 'ZOE'],
    genre: 'SHOOTER', popularity: [[1977, 0.3], [1978, 12], [1980, 14], [1982, 7], [1984, 2.5], [1990, 1], [2010, 2], [2030, 1]] },      // as if it were Space Invaders
  teal: { name: 'THE TEAL ONE', art: Machine.blank('#1f7f86', '#15585e', '#38a8b0', '#ff5fa2', 2), scores: ['#38c8b8', 127500, 'GUS'],
    genre: 'PLATFORMER', popularity: [[1980, 0.3], [1981, 11], [1982, 12], [1984, 4], [1990, 1.5], [2006, 1.5], [2007, 3], [2030, 1.5]] },      // as if it were Donkey Kong. a film about its record holders came out in 2007
  yellow: { name: 'THE YELLOW ONE', art: Machine.blank('#b8862e', '#80601f', '#e8b848', '#a83238', 0), scores: ['#f0d048', 6640],
    genre: 'SPORTS', popularity: [[1971, 0.3], [1972, 8], [1973, 10], [1975, 7], [1978, 2], [1983, 0.7], [2010, 1.2], [2030, 1]] },      // as if it were Pong
  'vague-pc': { name: 'THE PC WITH VAGUE', game: 'vague', desk: true },
  'start-crap-pc': { name: 'THE PC WITH START CRAP', game: 'start-crap', desk: true },
};
for (const [id, it] of Object.entries(Stock)) {
  if (!it.scores) continue;
  const [color, top, champ] = it.scores;
  Scores.register(id, { title: id, unit: 'POINTS', color, top, step: 10, champ });
  it.look = () => (({ look, score }) => 'NOT READY FOR YOU YET. THE TOP SCORE IS ' + score + ', BY ' + look.initials + '.')(Scores.best(id));
}
Object.defineProperty(Stock, 'in', { value(room, cabinets, desks = [], off = false) {
  const free = { cabinet: [...cabinets], desk: [...desks] }, dusty = id => {
    const years = Today.year - Today.world.things[id].since;
    return Stock[id].name + ', UNPLUGGED. ' + (years ? years + (years > 1 ? ' YEARS' : ' YEAR') + ' OF DUST ON IT.' : 'IT STILL SMELLS LIKE THE ARCADE.');
  };
  const dim = paint => (p, w, h) => { paint(p, w, h); p.fillStyle = 'rgba(16,14,30,.5)'; p.fillRect(0, 0, w, h); };
  return Today.world.rooms[room].map(id => {
    const { game, desk, look, genre, popularity } = Stock[id], art = Stock[id].art || Games[game].art, spot = free[desk ? 'desk' : 'cabinet'].shift();
    if (!off) return { ...spot, id, game, look, genre, popularity, ...(desk ? { desk: art.desk } : { art }) };
    return { ...spot, reminds: game, look: () => dusty(id), ...(desk ? { desk: { ...art.desk, screen() { }, poster() { }, about: 'THE BOX IS EMPTY. SO IS THE POSTER HOOK.' } } : { art: { ...art, screen() { }, sign: dim(art.sign) } }) };
  });
} });
