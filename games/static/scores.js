'use strict';
// High scores, for every machine. The people in town have theirs already, and you play to get in among them.
//
//   Scores.register(id, { title, unit, color, top, step, champ })   top: the best score, held by champ. everyone else's follows from how good they are.
//                                 step: scores are multiples of it. color: of the badge its champion wears
//   Scores.submit(id, score)      -> { id, score, from, entry }. from: your best until now. entry is null if this didn't beat it, or didn't make the table
//   Scores.screen(id, result, crowd)   a page for a game to show: { update(dt, pad), draw(g), tap(), done }. if there's an entry it climbs the table,
//                                 and the crowd (cabinet.js) cheers at every place it gains, the higher the louder
//   Scores.draw(g, id)            just the table, on a 256 x 224 screen
//   Scores.best(id)               the top one, { score, look }. the name is look.initials
//   Scores.of(id, initials)       the score of anyone in town but the player, or undefined
//   Scores.words(result)          the news about it, for someone who left without seeing the table
//   Scores.luck(text)             0 to 1, always the same for the same text
//   Scores.title(id), Scores.rank(id, score)    what the game is called, and what place a score of yours would have among everyone else's
// Whoever holds the top score of a machine wears its badge (look.badges, see characters.js).
// Your initials are those of whoever you're playing (cast.js), and the rest of the cast have scores like everyone else in town. Yours are among the
// things you've done (today.js), so each one counts from its year on.
const Scores = (() => {
  const ROWS = 8, W = 256, H = 224, ACE = 'DOT';
  // How good everyone is. One kid is far ahead, two are good, and most are easy enough to beat
  const SKILL = { DOT: 0.92, ZOE: 0.6, GUS: 0.5, MAX: 0.27, KAT: 0.13, BEN: 0.2, LEO: 0.16, TED: 0.1, PIP: 0.34, IVY: 0.23, RAY: 0.12, SAL: 0.18, NED: 0.08, FLO: 0.15 };
  for (const { initials, skill } of Object.values(Cast)) SKILL[initials] = skill;
  const games = {}, people = [...Object.values(Mannequin.cast).map(it => it.grown), ...Mannequin.kids, ...Mannequin.adults], you = () => Mannequin.cast[Save.me].grown;
  const theirs = id => games[id].theirs.filter(({ look }) => look !== you() && (!look.id || Today.around(look.id)));      // everyone's but yours, and those of the cast who are too young
  const mine = id => Today.world.you.scores[id];     // your best so far, as { score }. one row, like everyone else
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

  function luck(text) {                              // 0 to 1, always the same for the same words
    let h = 2166136261;
    for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39);
    return ((h ^ h >>> 15) >>> 0) / 4294967296;
  }
  function register(id, game) {
    const { top, step = 1, champ = ACE } = game, round = n => Math.max(step, Math.round(n / step) * step);
    games[id] = { ...game, theirs: people.map(look => ({ look, score: look.initials === champ ? top : round(top * Math.min(0.95, SKILL[look.initials] * (0.85 + 0.3 * luck(id + look.initials)))) })) };
    award();
  }
  const table = id => [...theirs(id), ...(mine(id) ? [{ entry: mine(id), look: you(), score: mine(id).score }] : [])]
    .sort((a, b) => b.score - a.score || !!a.entry - !!b.entry).slice(0, ROWS);      // to pass someone you have to beat them
  const best = id => table(id)[0];
  function award() {
    for (const look of people) look.badges = [];
    for (const [id, { color }] of Object.entries(games)) best(id).look.badges.push(color);
  }
  function submit(id, score) {
    const from = mine(id) ? mine(id).score : 0;
    if (score <= from) return { id, score, entry: null };
    Today.did({ did: 'score', id, score });
    const entry = mine(id);
    return { id, score, from, entry: table(id).some(row => row.entry === entry) ? entry : null };
  }
  const place = ({ id, entry }) => table(id).findIndex(row => row.entry === entry) + 1;
  const words = result => result.entry ? 'NUMBER ' + place(result) + ' ON ' + games[result.id].title + ', WITH ' + result.score + '!' : '';

  // The colors of someone's shirt and pants say who it is, before the initials do
  function draw(g, id) {
    heading(g, id);
    table(id).forEach((it, n) => row(g, it, n, n ? '#d8d4f0' : '#ffcf5a'));
  }
  function heading(g, id) {
    const { title, unit } = games[id];
    r(g, '#0c0b18', 0, 0, W, H); r(g, '#2a2450', 0, 0, W, 2); r(g, '#2a2450', 0, H - 2, W, 2);
    Font.draw(g, 'HIGH SCORES', W / 2, 11, '#ffcf5a', 3, 0.5);
    Font.draw(g, title + ': ' + unit, W / 2, 33, '#8a84b8', 1, 0.5);
  }
  function row(g, { look, score }, n, color) {       // n: how far down, and it can be between two places
    const y = Math.round(46 + n * 18);
    r(g, '#000000', 37, y - 1, 22, 12); r(g, look.shirt[1], 38, y, 10, 10); r(g, look.pants[1], 48, y, 10, 10);
    r(g, look.shirt[2], 38, y, 10, 2); r(g, look.pants[2], 48, y, 10, 2);
    Font.draw(g, look.initials, 76, y, color, 2); Font.draw(g, '' + score, 220, y, color, 2, 1);
  }

  // Your score counting up from your old best, or 0, and trading places with everyone it passes. Each one takes as long as the next
  function climb({ id, score, from }, crowd) {
    const cheer = place => crowd.victory(0.35 + 0.65 * (ROWS - place) / (ROWS - 1));      // from a small victory for the last place to the largest for first
    const WAIT = 0.7, EACH = 0.42, { step = 1 } = games[id], others = theirs(id).sort((a, b) => b.score - a.score).slice(0, ROWS);
    const stops = [from, ...others.map(o => o.score).filter(n => n >= from && n < score).reverse(), score], last = stops.length - 1;
    const at = others.map((o, n) => n + (o.score < from ? 1 : 0));   // where each row is now, sliding to where it should be
    let time = 0, value = from, mine = others.filter(o => o.score >= from).length, passed = ROWS - mine, alone = !mine;      // alone: first already, with nobody left to pass. beating that is still a new top score
    const slide = (now, to, dt) => now + Math.sign(to - now) * Math.min(Math.abs(to - now), dt * 5);
    return {
      get done() { return time >= WAIT + last * EACH + 0.3; },
      skip() { time = WAIT + last * EACH + 0.3; this.update(9); },
      update(dt) {
        time += dt;
        const k = Math.min(last, Math.max(0, (time - WAIT) / EACH)), i = Math.min(last - 1, Math.floor(k));
        value = k >= last ? score : stops[i] + (stops[i + 1] - stops[i]) * (k - i);
        const ahead = others.filter(o => o.score >= value).length;
        if (ROWS - ahead > passed) { passed = ROWS - ahead; Sound.tone(300 + passed * 80, 400 + passed * 100, 0.12); cheer(ahead + 1); }
        else if (alone && k >= last) { alone = false; cheer(1); }
        others.forEach((o, n) => { at[n] = slide(at[n], n + (o.score < value ? 1 : 0), dt); });
        mine = slide(mine, ahead, dt);
      },
      draw(g, color) {
        others.forEach((o, n) => { g.globalAlpha = Math.max(0, Math.min(1, ROWS - at[n])); row(g, o, at[n], at[n] < 0.5 ? '#ffcf5a' : '#d8d4f0'); });
        g.globalAlpha = 1;
        r(g, '#262048', 30, Math.round(43 + mine * 18), 196, 16);
        row(g, { look: you(), score: value === score ? score : Math.floor(value / step) * step }, mine, color);
      },
    };
  }

  function screen(id, result, crowd) {
    let time = 0;
    const rise = result.entry && climb(result, crowd), climbing = () => rise && !rise.done, land = () => { time = 0.5; Sound.tone(520, 1560, 0.4); };
    const page = {
      done: false,
      update(dt, pad) {
        time += dt;
        if (climbing()) {
          if (pad.hit.action && time > 0.5) rise.skip(); else rise.update(dt);
          if (!climbing()) land();
          return;
        }
        if (time < 0.5) return;
        if (pad.hit.action) page.done = true;
      },
      tap() { if (time <= 0.5) return; if (climbing()) { rise.skip(); land(); } else page.done = true; },
      draw(g) {
        if (!rise) draw(g, id);
        else { heading(g, id); rise.draw(g, climbing() ? '#5ff0e0' : time % 0.5 < 0.3 ? '#ffffff' : '#5ff0e0'); }
        if (climbing()) return;
        const best = mine(id), line = result.entry ? 'PRESS THE BUTTON'
          : 'YOU GOT ' + result.score + '. ' + (best && best.score >= result.score && table(id).some(it => it.entry === best) ? 'YOUR BEST IS ' + best.score + '.' : 'THE LAST ONE HERE GOT ' + table(id)[ROWS - 1].score + '.');
        if (!result.entry || time % 1 < 0.65) Font.draw(g, line, W / 2, 204, '#8a84b8', 1, 0.5);
      },
    };
    return page;
  }
  Today.watch(award);
  const of = (id, initials) => games[id] && (games[id].theirs.find(t => t.look.initials === initials) || {}).score;
  return { register, of, submit, screen, draw, best, words, luck, title: id => (games[id] ? games[id].title : id), rank: (id, score) => 1 + (games[id] ? theirs(id).filter(t => t.score >= score).length : 0) };
})();
