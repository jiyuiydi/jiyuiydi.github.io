'use strict';
// Every machine that can be moved from place to place, by its id in history.js. Where each one is comes from there.
//   Stock[id]     { name, game }          one of Games, or { name, art, look } without a game yet. desk: it's a PC on a desk
//   Stock.in(room, cabinets, desks, off)  the machines in a room now, ready for Stations(). each goes to the next free spot of its kind: { x, y, dir }
//                                         off: they're unplugged, and there's only something to say about them, but you can still guess what they remind you of
// Those without a game yet do have high scores: scores is [badge color, the top one, whose it is if not the usual kid's]
const Stock = {
  'start-crap': { name: 'START CRAP', game: 'start-crap' },
  'manga-man': { name: 'MANGA MAN', game: 'manga-man' },
  vague: { name: 'VAGUE', game: 'vague' },
  breadline: { name: 'BREADLINE', game: 'breadline' },
  orange: { name: 'THE ORANGE ONE', art: Machine.blank('#b85424', '#80381a', '#f08040', '#fff3c4', 1), scores: ['#f08040', 31900, 'ZOE'] },
  teal: { name: 'THE TEAL ONE', art: Machine.blank('#1f7f86', '#15585e', '#38a8b0', '#ff5fa2', 2), scores: ['#38c8b8', 127500, 'GUS'] },
  yellow: { name: 'THE YELLOW ONE', art: Machine.blank('#b8862e', '#80601f', '#e8b848', '#a83238', 0), scores: ['#f0d048', 6640] },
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
    const { game, desk, look } = Stock[id], art = Stock[id].art || Games[game].art, spot = free[desk ? 'desk' : 'cabinet'].shift();
    if (!off) return { ...spot, game, look, ...(desk ? { desk: art.desk } : { art }) };
    return { ...spot, reminds: game, look: () => dusty(id), ...(desk ? { desk: { ...art.desk, screen() { }, poster() { }, about: 'THE BOX IS EMPTY. SO IS THE POSTER HOOK.' } } : { art: { ...art, screen() { }, sign: dim(art.sign) } }) };
  });
} });
