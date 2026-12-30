'use strict';
// The player's journal, on the nightstand: everything they have done, in the order of the years. A bookmark shows where now is. What's below it was
// done in later years. From here it hasn't happened yet, but it has been written down.
//   Journal.open()     read it
//   Journal.lines()    what it says, as [{ year, text, later }]
const Journal = (() => {
  const W = 236, H = 172, ROW = 10, TOP = 32, SHOW = 12, PAPER = '#f8f0dc', INK = '#2c2430', BLUE = '#5a78c0', RED = '#c83a3a', GRAY = '#9a8c78';
  const r = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, title = id => (Games[id] ? Games[id].title : id);
  const plain = text => text.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const TEXT = {
    goat: () => 'MET GOAT. IT CAME OUT OF ' + ({ kof: 'A BROKEN ARCADE GAME.', gln: 'THE TV, AFTER THE LAST LETTER.', ckh: 'THE TV, THROUGH A HOLE IN A FORCE FIELD.' }[Save.me] || 'A BOX.'),
    read: () => 'READ ABOUT THE MASTER PLAN IN A MAGAZINE. I NEED ONE!',
    wished: () => 'ASKED FOR A MASTER PLAN. THEY SAID OK! AND THEN THEY SAID GO TO BED.',
    slept: () => '',                                 // it's in between the others
    strolled: () => '',
    bored: () => 'GOAT SAYS THIS TOWN ISN\'T MUCH FUN RIGHT NOW, AND WE SHOULD SLEEP FOR A FEW YEARS.',
    opened: () => 'GOT A MASTER PLAN! MY VERY OWN GAME MACHINE!',
    searched: () => 'LOOKED FOR THE GAMES. THERE WERE NO GAMES.',
    told: () => 'ASKED WHERE THE GAMES ARE. NOBODY KNEW THEY ARE EXTRA.',
    dusted: () => 'DAD FOUND HIS OLD GAME MACHINE IN THE GARAGE. IT IS OLDER THAN I AM!',
    mended: () => 'TOOK A BROKEN GAME MACHINE APART WITH DAD, AND PUT IT BACK TOGETHER. NOW IT WORKS. WE DON\'T KNOW WHY.',
    keep: ({ id }, again) => { const it = Mementos[id]; return it && (again ? 'FOUND ' + it.name + ' AGAIN, AND WROTE IN IT.' : 'FOUND ' + it.name + ', ' + it.from + '.'); },
    score({ id, score }) { const n = Scores.rank(id, score); return 'SCORED ' + score + ' ON ' + Scores.title(id) + (n === 1 ? '. TOP SCORE!' : n <= 8 ? '. NUMBER ' + n + '.' : '.'); },
    guess: ({ id }) => Games[id] && title(id) + ' REMINDED ME OF ' + plain(Games[id].real) + '.',
    quarter: ({ id }) => 'FOUND A QUARTER ' + ({ bed: 'BEHIND MY BED', home: 'ON MY STREET', main: 'ON THE MAIN STREET', arcade: 'IN A CORNER', warehouse: 'IN THE WAREHOUSE' }[id] || 'ON THE GROUND') + '.',
    cartridge: ({ id, place, at }) => (place === 'shelf' && at !== Save.me ? 'GAVE ' + title(id.split(' ')[1]) + ' BACK TO ' + at.toUpperCase() + '.' : ''),      // otherwise it only went from here to there
    borrow: ({ id }) => 'BORROWED ' + title(id.split(' ')[1]) + ' FROM ' + id.split(' ')[0].toUpperCase() + '.',
    lend: ({ game, to, pay }) => 'LENT ' + title(game) + ' TO ' + to.toUpperCase() + ' FOR ' + pay + (pay === 1 ? ' QUARTER.' : ' QUARTERS.'),
    spend: () => '',                                 // too many to write down
    gone: () => 'THE ARCADE WAS GONE. IT WAS A CLOTHING STORE!',
    asked: () => 'HEARD THE GAMES WENT TO A WAREHOUSE.',
    found: () => 'FOUND ALL THE GAMES IN THE WAREHOUSE.',
  };
  function lines() {
    const seen = new Set();
    return Today.deeds().map(deed => { const key = deed.did + deed.id + (deed.to || ''), text = TEXT[deed.did](deed, seen.has(key)); seen.add(key); return { year: deed.year, text, later: deed.year > Today.year }; }).filter(it => it.text);
  }

  function open() {
    const wide = W - 60, rows = [], add = it => Font.wrap(it.text, wide).forEach((text, n) => rows.push({ ...it, text, year: n ? '' : it.year }));
    const all = lines(), now = all.filter(it => !it.later), later = all.filter(it => it.later);
    if (!now.length) add({ year: '', text: later.length ? 'NOTHING YET.' : 'NOTHING YET. TODAY IS A GOOD DAY TO START.' });
    now.forEach(add); const mark = rows.length; rows.push({ mark: true }); later.forEach(add);
    const last = Math.max(0, rows.length - SHOW);
    let top = Math.max(0, Math.min(last, mark - SHOW + 4)), held = 0, finger = null;
    const leave = () => { Sound.hiss(0.08, 0.02); Engine.pop(); }, scroll = to => { top = Math.max(0, Math.min(last, Math.round(to))); };
    Sound.hiss(0.12, 0.03);
    Engine.push({
      pixel: (w, h) => Math.max(1, Math.floor(Math.min(w / (W + 12), h / (H + 12)) * 4) / 4),
      update(dt) {
        if (['action', 'fire', 'cancel'].some(Input.hit)) { leave(); return; }
        const by = { up: -1, down: 1, left: 1 - SHOW, right: SHOW - 1 }[Input.direction()];
        if (!by) { held = 0; return; }
        const before = held; held += dt;
        if (before === 0 || held > 0.35 && Math.floor(before / 0.07) !== Math.floor(held / 0.07)) scroll(top + by);
      },
      wheel(by) { scroll(top + Math.sign(by) * 2); },
      pointer(type, x, y) {                          // drag to read on, tap to put it down
        if (type === 'down') finger = { y, top, moved: false };
        else if (type === 'move' && finger) { if (Math.abs(y - finger.y) > 4) finger.moved = true; if (finger.moved) scroll(finger.top + (finger.y - y) / ROW); }
        else if (type === 'up' && finger) { const { moved } = finger; finger = null; if (!moved) leave(); }
      },
      draw(g, gw, gh) {
        const x = Math.floor((gw - W) / 2), y = Math.floor((gh - H) / 2), mid = x + W / 2;
        r(g, 'rgba(6,6,18,.7)', 0, 0, gw, gh);
        r(g, '#101018', x - 3, y - 3, W + 6, H + 6); r(g, '#7a3040', x - 2, y - 2, W + 4, H + 4); r(g, PAPER, x + 2, y, W - 4, H); r(g, '#e4d8bc', x + 2, y, 5, H);
        for (let j = 0; j < SHOW; j++) r(g, '#dcd4d8', x + 12, y + TOP + 7 + j * ROW, W - 24, 1);
        r(g, '#e8a8a8', x + 40, y + 2, 1, H - 4);
        Font.draw(g, 'MY JOURNAL', mid, y + 10, INK, 2, 0.5);
        rows.slice(top, top + SHOW).forEach((it, n) => {
          const at = y + TOP + n * ROW;
          if (it.mark) {                             // the ribbon
            r(g, RED, x - 4, at - 1, W + 2, 9); r(g, '#8f2434', x - 4, at + 8, 4, 2);
            Font.draw(g, 'NOW IT IS ' + Today.year + (later.length ? '. STILL TO COME:' : ''), x + 46, at + 1, '#ffffff'); return;
          }
          Font.draw(g, '' + it.year, x + 15, at + 1, it.later ? BLUE : RED); Font.draw(g, it.text, x + 46, at + 1, it.later ? BLUE : INK);
        });
        if (top > 0) for (let i = 0; i < 3; i++) r(g, GRAY, x + W - 14 - i, y + TOP - 6 + i, 1 + i * 2, 1);
        if (top < last) for (let i = 0; i < 3; i++) r(g, GRAY, x + W - 14 - i, y + TOP + SHOW * ROW + 4 - i, 1 + i * 2, 1);
        Font.draw(g, Input.touch ? (last ? 'DRAG TO READ, TAP WHEN DONE' : 'TAP WHEN DONE') : (last ? Input.pair('up', 'down') + ' TO READ, ' : '') + Input.name('action') + ' WHEN DONE', mid, y + H - 11, GRAY, 1, 0.5);
      },
    });
  }
  return { open, lines };
})();
