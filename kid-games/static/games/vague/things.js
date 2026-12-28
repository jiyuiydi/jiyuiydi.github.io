'use strict';
// Vague: what each letter could stand for. The player decides which, just as they first touch (run.js).
// What troubles you pays gold when it's beaten. What helps you costs gold to choose. The choices go from
// hardest to easiest, so the first is never one that costs.
//
//   name, gold, health, hit     below 0, gold is the price. a hit of 0 is harmless, and is never struck with a tool
//   act(me, run)                its turn. without one it steps closer, and hits if it began its turn beside you
//   ready(me)                   optional, when to show its second picture. without one it goes back and forth
//   saved(me, run)              optional, as its health runs out. true if that wasn't the end of it
//   after(me, run)              optional, once it's beaten
//   beaten, ended               for the tale: IT ... , and how it ended you
//   colors, pictures            8 x 8, two of them. a dot is clear, a letter is one of the colors
Vague.letters = {
  B: [
    {
      name: 'BAT', gold: 1, health: 1, hit: 1, beaten: 'SHOOED A BAT', ended: 'BOTHERED TO BITS BY A BAT',
      act(me, run) { if (run.roll(2)) run.wander(me); else run.hunt(me); },
      colors: { p: '#a884e8', d: '#6a4aa8', e: '#ffe04a' },
      pictures: ['d......d/pd....dp/ppd..dpp/pppppppp/.peppep./..pppp../...pp.../........', '......../.p....p./..pppp../..eppe../.pppppp./pppppppp/pd.dd.dp/d......d'],
    },
    {
      name: 'BEE', gold: 2, health: 1, hit: 3, beaten: 'SWATTED A BEE', ended: 'STUNG BY A BEE',
      act(me, run) {                                 // two steps to your one, and a single sting
        if (run.beside(me)) { run.hurt(me); run.leave(me, 'IT STINGS, AND FLIES AWAY!'); return; }
        run.step(me); if (!run.beside(me)) run.step(me);
      },
      colors: { y: '#ffd23a', k: '#4a3410', w: '#d8f4ff' },
      pictures: ['..ww.ww./..ww.ww./...www../.ykykyy./yykykyky/kykykyyy/.ykykyy./........', '......../......../wwwwwww./.ykykyy./yykykyky/kykykyyy/.ykykyy./........'],
    },
    {
      name: 'BABY', gold: -3, health: 1, hit: 0, beaten: 'PUT A BABY DOWN FOR A NAP', ended: '',
      // sits still. one you've already named only cries if you come close
      act(me, run) { if (!me.cried && run.near(me, 2)) { me.cried = true; run.say('WAAAAH! THE WHOLE FLOOR IS AWAKE.'); run.event('cry', me); run.wakeAll(); } },
      ready: me => me.cried,
      colors: { s: '#ffc9a0', h: '#a86a3a', k: '#402418', b: '#7ad0ff', w: '#ffffff', m: '#e0485a' },
      pictures: ['...h..../..ssss../.ssssss./.skssks./.ssssss./..swws../..bbbb../.bbbbbb.', '...h..../b.ssss.b/.ssssss./.skssks./bsmmmmsb/..smms../..bbbb../.bbbbbb.'],
    },
  ],
  T: [
    {
      name: 'TEACHER', gold: 1, health: 2, hit: 1, beaten: 'ANSWERED A TEACHER CORRECTLY', ended: 'TOLD TO SIT DOWN BY A TEACHER, AND NEVER GOT UP',
      act(me, run) { if (!me.spoke && run.near(me, 3)) { me.spoke = true; run.stun('SIT DOWN! YOU MISS A TURN.'); run.event('shout', me); } else run.hunt(me); },
      ready: me => !me.spoke,
      colors: { h: '#8a5a34', s: '#ffc9a0', k: '#20283a', g: '#48b878', w: '#ffffff', r: '#e0485a' },
      pictures: ['..hhhh../.hssssh./.hkskkh./..ssss../.gggggg./.sggggs./..gggg../..k..k..', '..hhhh.s/.hssssh./.hkskkhs/..srrs.g/.gggggg./.sgggg../..gggg../..k..k..'],
    },
    {
      name: 'TOASTER', gold: 2, health: 2, hit: 2, beaten: 'UNPLUGGED A TOASTER', ended: 'TOASTED BY A TOASTER',
      act(me, run) {                                 // glows for a turn, then shoots the way it was facing
        if (me.aim) { const aim = me.aim; me.aim = null; run.shoot(me, aim); return; }
        me.aim = run.aim(me);
        if (me.aim) run.event('glow', me); else run.step(me);
      },
      ready: me => !!me.aim,
      colors: { c: '#c8d4e0', d: '#7a8ca0', b: '#e8a850', k: '#20283a', r: '#ff5a2a', y: '#ffe04a' },
      pictures: ['......../......../.kkkkkk./cccccccc/ckcccckc/cccccccc/dddddddd/.k....k.', '.bb..bb./.bb..bb./.ryryry./cccccccc/crccccrc/cccccccc/dddddddd/.k....k.'],
    },
    {
      name: 'TROLL', gold: 3, health: 5, hit: 4, beaten: 'OUT-TROLLED A TROLL', ended: 'FLATTENED BY A TROLL',
      act(me, run) { if (me.up) run.hunt(me); me.up = !me.up; },      // every other turn, and you can see which
      ready: me => me.up,
      colors: { g: '#6cc04a', d: '#3f8a34', k: '#18281a', w: '#ffffff', b: '#a8703a' },
      pictures: ['.gggg.../gkggkg../gggggg../gwggwg../.dddd..b/gddddggb/.dddd.bb/.gg.gg.b', '.gggg.bb/gkggkgbb/ggggggbb/gwggwgb./.ddddgb./gdddd.../.dddd.../.gg.gg..'],
    },
  ],
  C: [
    {
      name: 'CRAB', gold: 2, health: 3, hit: 2, beaten: 'TIPPED OVER A CRAB', ended: 'PINCHED BY A CRAB',
      act(me, run) {                                 // only pinches sideways. from above or below you get every other hit in free
        const dx = run.hero.x - me.x, dy = run.hero.y - me.y;
        if (run.beside(me)) { if (!dy) run.hurt(me); else { me.tired = !me.tired; if (!me.tired && !run.shift(me, 1, 0)) run.shift(me, -1, 0); } return; }
        if (Math.abs(dx) !== 1 || Math.abs(dy) !== 1 || !run.shift(me, 0, dy)) run.step(me);
      },
      colors: { r: '#f0603a', d: '#a83018', k: '#ffffff' },
      pictures: ['rr....rr/r.k..k.r/r.r..r.r/.rrrrrr./rrdrrdrr/.rrrrrr./r.r..r.r/........', '......../rr....rr/r.k..k.r/rrrrrrrr/.rdrrdr./rrrrrrrr/.r.rr.r./........'],
    },
    {
      name: 'CLOWN', gold: 3, health: 3, hit: 2, beaten: 'OUT-JOKED A CLOWN', ended: 'HONKED AT BY A CLOWN, ONE TIME TOO MANY',
      act(me, run) {                                 // stands and giggles, then is suddenly right beside you
        me.count = (me.count || 0) + 1;
        if (run.beside(me)) run.hurt(me); else if (me.count >= 4) { me.count = 0; run.appear(me); run.say('SURPRISE!'); }
      },
      ready: me => me.count >= 3,
      colors: { y: '#ffd23a', h: '#ff5a3a', s: '#ffffff', k: '#20283a', n: '#ff2a3a', r: '#ff2a3a', b: '#4a8af0' },
      pictures: ['...yy.../..yyyy../hhsssshh/hskssksh/.ssnnss./.srrrrs./..ssss../.bybbyb.', '..yy..../..yyyy../hhsssshh/hskssksh/.ssnnss./.srrrrs./..srrs../b.ybby.b'],
    },
    {
      name: 'CAT', gold: -2, health: 1, hit: 0, beaten: 'PETTED A CAT', ended: '',
      act() {},                                      // doesn't care about you
      colors: { o: '#f0a040', k: '#20283a', p: '#ff9ab0', w: '#fff0d8' },
      pictures: ['o..o..../oooo...o/okok...o/oopo..o./.ooooo../.oowooo./.oowooo./.o.o.oo.', 'o..o..../oooo..../okok..oo/oopo...o/.oooooo./.oowooo./.oowooo./.o.o.oo.'],
    },
  ],
  G: [
    {
      name: 'GOOSE', gold: 2, health: 2, hit: 1, beaten: 'OUT-HONKED A GOOSE', ended: 'CHASED OFF BY A GOOSE',
      act(me, run) {                                 // with your potion it runs, but has to catch its breath
        if (me.has) { me.count = (me.count || 0) + 1; if (me.count % 3) run.flee(me); return; }
        if (run.beside(me) && run.pocket) run.steal(me); else run.hunt(me);
      },
      colors: { w: '#ffffff', d: '#b0bcc8', o: '#ff9a2a', k: '#20283a' },
      pictures: ['.www..../okww..../oo.w..../..ww...w/..wwwwww/..wwdwww/...wwww./...o.o..', '.www..../okww..ww/oo.w.www/..wwwwww/..wwddww/..wwwwww/...wwww./..o...o.'],
    },
    {
      name: 'GHOST', gold: 3, health: 3, hit: 2, beaten: 'UN-HAUNTED A GHOST', ended: 'HAUNTED BY A GHOST',
      act(me, run) { if (run.beside(me)) run.hurt(me); else run.drift(me); },      // walls don't matter to it
      colors: { w: '#dce8ff', k: '#28305a' },
      pictures: ['..wwww../.wwwwww./.wkwwkw./.wkwwkw./.wwwwww./.wwkkww./.wwwwww./.w.ww.w.', '..wwww../.wwwwww./.wkwwkw./.wkwwkw./wwwwwwww/.wkkkkw./.wwkkww./..w..w..'],
    },
    {
      name: 'GRANDMA', gold: -2, health: 1, hit: 0, beaten: 'HUGGED A GRANDMA', ended: '',
      act(me, run) { if (!run.beside(me)) run.step(me); else if (!me.pinched) { me.pinched = true; run.stun('SHE PINCHES YOUR CHEEK. YOU MISS A TURN.'); run.event('pinch', me); } },
      after(me, run) { run.eat(); run.say('SHE GIVES YOU A SANDWICH.'); },
      colors: { h: '#d0d4e0', s: '#ffc9a0', k: '#20283a', p: '#a86ae0', r: '#e0485a' },
      pictures: ['..hhhh../.hhhhhh./.hssssh./.hksskh./..ssss../.pppppp./.spppps./..pppp..', '..hhhh../.hhhhhh./.hssssh./shksskhs/p.srrs.p/pppppppp/..pppp../..pppp..'],
    },
  ],
  O: [
    {
      name: 'ORC', gold: 3, health: 4, hit: 2, beaten: 'OUT-WRESTLED AN ORC', ended: 'RUN OVER BY AN ORC',
      act(me, run) { me.runs = !!run.aim(me); if (run.beside(me)) run.hurt(me); else { run.step(me); if (me.runs) run.step(me); } },      // in a straight line, it charges
      ready: me => me.runs,
      colors: { g: '#7aa84a', d: '#4a7030', k: '#18281a', w: '#ffffff', b: '#8a5a34', r: '#ff5a2a' },
      pictures: ['..gggg../.gggggg./.gkggkg./.gggggg./.wgddgw./..gggg../.bbbbbb./.g.bb.g.', 'g.gggg.g/gggggggg/.grggrg./.gggggg./.wkkkkw./..gggg../.bbbbbb./..g..g..'],
    },
    {
      name: 'OBLEX', gold: 2, health: 2, hit: 1, beaten: 'MOPPED UP AN OBLEX', ended: 'SOAKED UP BY AN OBLEX, AND FORGOTTEN',
      act(me, run) { if (!run.beside(me)) run.step(me); else if (run.hurt(me) && !me.full) me.full = run.muddle(); },      // eats what you know, one letter each
      ready: me => me.full,
      colors: { o: '#c85a9a', d: '#8a2a6a', l: '#ffa8d8', k: '#2a1028' },
      pictures: ['......../..oooo../.olloooo/.okookoo/oooooooo/ookkkkoo/oooooooo/dddddddd', '..oooo../.olloooo/.okookoo/.ooooooo/.okkkkoo/.okkkkoo/oooooooo/dddddddd'],
    },
    {
      name: 'MIRROR', gold: 0, health: 1, hit: 0, beaten: 'LOOKED IN A MIRROR', ended: '', shows: true,      // look in it to decide what you are
      act(me, run) { if (run.last && !run.last.hit && !run.beside(me)) run.shift(me, -run.last.dx, -run.last.dy); },      // does what you just did, the other way around
      after(me, run) { run.say('LOOKING GOOD, ' + run.names['@'].name + '.'); },
      colors: { f: '#e0b040', g: '#7ab8e0', w: '#ffffff', k: '#20406a' },
      pictures: ['..ffff../.fggggf./fggwwggf/fgwwgggf/fgwggggf/fggggggf/.fggggf./..ffff..', '..ffff../.fggggf./fgkggkgf/fggggggf/fgkggkgf/fggkkggf/.fggggf./..ffff..'],
    },
    {
      name: 'SHIELD', gold: -3, health: 1, hit: 0, beaten: 'PICKED UP A SHIELD', ended: '', does: 'IT STOPS TWO HITS COMPLETELY.',
      act() {},
      after(me, run) { run.shield = 2; },
      colors: { e: '#9ab0c8', b: '#4a7ad8', y: '#ffd23a' },
      pictures: ['..eeee../.ebbbbe./ebbyybbe/ebyyyybe/ebyyyybe/ebbyybbe/.ebbbbe./..eeee..'],
    },
  ],
  S: [
    {
      name: 'SOCK', gold: 1, health: 1, hit: 1, beaten: 'PUT A SOCK IN A DRAWER', ended: 'OUTWITTED BY A SOCK',
      after(me, run) { if (me.pair) return; const other = run.join(me); if (other) { other.pair = true; run.say('ITS OTHER HALF TURNS UP!'); } },
      colors: { w: '#ffffff', r: '#ff6a8a' },
      pictures: ['..wwww../..rrrr../..wwww../..rrrr../..wwww../.wwwww../wwwwww../rrwww...', '...wwww./...rrrr./...wwww./...rrrr./..wwwww./.wwwwww./wwwwwww./rrwww...'],
    },
    {
      name: 'SNAKE', gold: 2, health: 2, hit: 2, beaten: 'UNTANGLED A SNAKE', ended: 'TIED IN KNOTS BY A SNAKE',
      act(me, run) { if (run.beside(me)) run.hurt(me); else if (run.near(me, 3)) { run.step(me); run.step(me); } },      // still, until you come close
      colors: { g: '#8ad04a', d: '#3f8a34', k: '#18281a', r: '#ff5a6a' },
      pictures: ['......../.ggg..../gkgg..../r..gg.../..ggdg../.gd...../.gdgdgdg/..gggg..', '.ggg..../gkgg..../r.gg..../...gd.../..gg..../.gd...../.gdgdgg./..ggggdg'],
    },
    {
      name: 'SKELETON', gold: 3, health: 2, hit: 2, beaten: 'TOOK A SKELETON APART, TWICE', ended: 'RATTLED BY A SKELETON',
      saved(me, run) { if (me.back) return false; me.back = true; run.comeBack(me); run.say('IT PUTS ITSELF BACK TOGETHER!'); return true; },
      colors: { w: '#f4f0e0', k: '#28243a' },
      pictures: ['..wwww../.wwwwww./.wkwwkw./..wwww../..wkkw../.w.ww.w./..wwww../..w..w..', '..wwww../.wwwwww./.wkwwkw./..wwww../w.kwwk.w/.wwwwww./...ww.../.w....w.'],
    },
  ],
};
// The harder it is, the more it pays
for (const list of Object.values(Vague.letters)) list.sort((a, b) => b.gold - a.gold);

// Letters that lie still are tools, named as you pick up the first. Each works 8 times, and the next one is as good as new.
//   power     added to each hit        reach    hits from one square farther off        block    taken off each hit on you
Vague.tools = {
  P: [
    { name: 'POOL NOODLE', gold: 0, reach: true, does: 'IT HITS FROM FARTHER AWAY.', colors: { p: '#ff6ab0', d: '#c03a80' }, pictures: ['......pp/.....ppp/....pppd/...pppd./..pppd../.pppd.../pppd..../ppd.....'] },
    { name: 'PARASOL', gold: -2, block: 1, does: 'IT SOFTENS WHAT HITS YOU.', colors: { r: '#ff5a5a', w: '#ffffff', b: '#c89050' }, pictures: ['...rr.../.rrwwrr./rrrwwrrr/r.r.br.r/....b.../....b.../..b.b.../..bbb...'] },
    { name: 'PAN', gold: -4, power: 1, does: 'IT HITS TWICE AS HARD.', colors: { k: '#5a6878', d: '#9aaac0', b: '#c08040' }, pictures: ['.kkkk.../kddddk../kddddk../kddddk../kddddk../.kkkkb../......b./.......b'] },
  ],
};

// These lie still too, and are named as you step on the first. run.js does what they do.
//   price    what the menu says, if gold isn't quite it
//   shove    how many squares it knocks things back. it goes in your hand, and works 8 times
Vague.items = {
  A: [
    { name: 'APPLE', gold: 0, does: 'EACH ONE HEALS 4 HEARTS.', colors: { g: '#6cc04a', b: '#a86a3a', r: '#e8404a', l: '#ffb0a8' }, pictures: ['....gg../...b..../.rrrrrr./.rlrrrr./.rlrrrr./.rrrrrr./..rrrr../........'] },
    { name: 'PIZZA', gold: -3, does: 'EACH ONE HEALS 8 HEARTS.', colors: { y: '#ffd860', c: '#d08a40', r: '#e8404a' }, pictures: ['...yy.../...yy.../..yyyy../..yrry../.yyrryy./.yyyyyy./yryyyyry/cccccccc'] },
  ],
  '*': [
    { name: 'GOLD', gold: 2, price: 'PAYS 1 TO 3', does: 'SHINY.', colors: { y: '#ffd23a', d: '#b8861e', w: '#fff3c4' }, pictures: ['......../......../...yy.../..ywyy../..yyyd../.wyydyy./yyydyyyd/.dddddd.'] },
    { name: 'EXPLOSIVES', gold: 0, price: 'NO GOLD', does: 'TWO EACH. THE BUTTON LIGHTS ONE. THEN TAKE THREE STEPS AWAY.', colors: { k: '#4a5468', l: '#9aaac0', f: '#c89050', y: '#ffe04a', r: '#ff5a2a' }, pictures: ['.....fy./....f.r./..kkkk../.kllkkk./.klkkkk./.kkkkkk./.kkkkkk./..kkkk..', '....yry./....fy../..kkkk../.kllkkk./.klkkkk./.kkkkkk./.kkkkkk./..kkkk..'] },
    { name: 'SHURIKEN', gold: 0, price: 'NO GOLD', does: 'THREE EACH. EVERY HIT THROWS ONE, NEAR OR FAR.', colors: { s: '#c8d4e0', d: '#7a8ca0' }, pictures: ['...s..../...ss.../...ss.ss/..dssss./.ssssd../ss.ss.../...ss.../....s...', '.s....s./.ss..ss./..ssss../...sd.../...ds.../..ssss../.ss..ss./.s....s.'] },
  ],
  '!': [
    { name: 'POTION', gold: 0, does: 'DRINK IT TO FIND OUT WHICH KIND.', colors: { w: '#dce8ff', g: '#8aa0b8', p: '#ff8ad0', l: '#ffffff' }, pictures: ['...ww.../...gg.../...gg.../.pppppp./.plpppp./.plpppp./.pppppp./..pppp..'] },
    { name: 'CANDLE', gold: -2, does: 'YOU SEE FARTHER. WHAT YOU SEE DOES NOT WAKE UP.', colors: { y: '#ffe04a', o: '#ff9a2a', w: '#f4ecd8', d: '#c8bc9c' }, pictures: ['...y..../...oy.../...oo.../...ww.../...wd.../...wd.../...wd.../..dddd..', '....y.../...yo.../...oo.../...ww.../...wd.../...wd.../...wd.../..dddd..'] },
    { name: 'BASEBALL BAT', gold: -3, shove: 2, does: 'IT KNOCKS THINGS BACK TWO SQUARES.', colors: { b: '#d89a58', d: '#a86a34', k: '#7a5a48', w: '#ffffff', r: '#e0485a' }, pictures: ['...bd.../..bbbd../..bbbd../...bd.../...bd.../...kk.../...wr.../...rw...'] },
  ],
};

// What you are, once you have looked in a mirror (run.js does what they do)
Vague.selves = {
  '@': [
    { name: 'ATHLETE', gold: 0, does: 'EVERY FOURTH STEP TAKES NO TIME.', colors: { h: '#8a5a34', r: '#ff5a5a', s: '#ffc9a0', k: '#20283a', w: '#ffffff', b: '#4a8af0' }, pictures: ['..hhhh../.rrrrrr./.skssks./..ssss../.swwwws./s.wwww.s/..bbbb../.s....s.', '..hhhh../.rrrrrr./.skssks./..ssss.s/.swwwws./s.wwww../..bbbbs./.s......'] },
    { name: 'ARCHAEOLOGIST', gold: -2, does: 'YOU KNOW WHERE EVERY * IS. YOU HATE SNAKES.', colors: { h: '#a8703a', d: '#6a4424', s: '#ffc9a0', k: '#20283a', j: '#8a5a34', w: '#f0e0b8' }, pictures: ['..hhhh../..dddd../hhhhhhhh/.skssks./..ssss../.jjwwjj./sjjwwjjs/..d..d..', '..hhhhww/..ddddw./hhhhhhhh/.skssksw/..ssss.s/.jjwwjjj/sjjwwjj./..d..d..'] },
    { name: 'ATTORNEY', gold: -3, does: 'NOBODY MAY HIT YOU WITHOUT AN OBJECTION FIRST.', colors: { h: '#6a4424', s: '#ffc9a0', k: '#20283a', n: '#5a70c0', r: '#e0485a' }, pictures: ['..hhhh../.hhhhhh./.skssks./..ssss../.nnrrnn./snnrrnns/.nnnnnn./..n..n..', '..hhhh../.hhhhhh./.skssks./..srrs../.nnrrnss/snnrrn../.nnnnnn./..n..n..'] },
    { name: 'ATTENDANT', gold: -4, does: 'GOLD IS WORTH DOUBLE TO YOU.', colors: { c: '#e0485a', s: '#ffc9a0', k: '#20283a', t: '#38a8b0', y: '#ffd23a', r: '#e0485a', b: '#5a70c0' }, pictures: ['..cccc../.ccccccc/.skssks./..ssss../.tttytt./stttttts/..bbbb../..b..b..', '..cccc../.ccccccc/.skssks./..srrs../.tttytty/sttttts./..bbbb../..b..b..'] },
  ],
};

// The letter that lies before something in the way, and what each meaning gets you past
Vague.helps = {
  R: [
    { name: 'ROPE', gold: 0, past: 'PIT', does: 'DOWN ONE SIDE, AND UP THE OTHER.', colors: { r: '#e0b878', d: '#a87838' }, pictures: ['rd....rd/.rd..rd./..rdrd../...rd.../..rdrd../.rd..rd./rd....rd/r......r'] },
    { name: 'RAFT', gold: 0, past: 'RIVER', does: 'ALL ABOARD.', colors: { b: '#a86a3a', d: '#6a4424', w: '#ffffff' }, pictures: ['...ww.../...www../...wwww./...d..../bbbbbbbb/dddddddd/bbbbbbbb/.d.dd.d.'] },
    { name: 'ROCKET', gold: 0, past: 'WALL', does: 'THREE. TWO. ONE. BOOM.', colors: { r: '#ff5a5a', w: '#ffffff', b: '#5a9aff', y: '#ffd23a' }, pictures: ['...rr.../..rrrr../..wwww../..wbbw../..wwww../.rwwwwr./.r.yy.r./...yy...'] },
  ],
};
// The Thing of Great Importance. It is only ever an M on the screen, and it is always this
Vague.manual = { name: 'MANUAL', gold: 0, does: 'SO THAT IS WHERE IT WENT.', colors: { b: '#4a8af0', d: '#2a58a8', w: '#ffffff', y: '#ffd23a' }, pictures: ['.bbbbbb./dybbbybw/dyybyybw/dybybybw/dybbbybw/dybbbybw/dbbbbbbw/.dwwwwww'] };
Vague.obstacles = Vague.helps.R.map(it => it.past);
Vague.every = { ...Vague.letters, ...Vague.tools, ...Vague.items, ...Vague.helps, ...Vague.selves };       // the Thing isn't in it, since there's no choosing that one
Vague.called = letter => (/[AEFHILMNORSX@]/.test(letter) ? 'AN ' : 'A ') + letter;      // as it's said out loud
Vague.a = name => (/^(GOLD|EXPLOSIVES)$/.test(name) ? '' : /^[AEIOU]/.test(name) ? 'AN ' : 'A ') + name;

// Which color does what is mixed up anew each run
Vague.potions = {
  healthy: { name: 'HEALTHY', says: 'IT TASTES HEALTHY. ALL BETTER!' },
  strong: { name: 'STRONG', says: 'YOU FEEL STRONG, UNTIL THE NEXT FLOOR.' },
  ghostly: { name: 'GHOSTLY', says: 'YOU CAN WALK THROUGH WALLS!' },
  burpy: { name: 'BURPY', says: 'BUUURP! EVERYONE HEARD THAT.' },
  forgetful: { name: 'FORGETFUL', says: 'WAIT. WHAT WAS EVERYTHING AGAIN?' },
};
Vague.colors = { RED: '#ff5a5a', BLUE: '#5a9aff', ORANGE: '#ff9a2a', PINK: '#ff8ad0', PURPLE: '#b06af0' };

// Yours to keep if you get out. Its page is what you said each letter was
Mementos['vague-manual'] = { name: 'THE MANUAL', from: 'FROM VAGUE', says: 'IT IS IN YOUR HANDWRITING.', colors: Vague.manual.colors, picture: Vague.manual.pictures[0] };
