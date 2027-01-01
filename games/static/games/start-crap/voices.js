'use strict';
// Start Crap: what the units say when they're picked, or sent somewhere. The humans are recorded (recordings.js). Everyone else is worked out. Either way, each one's made the first time it's needed, then kept.
//   StartCrap.voices.next(kind)   -> { samples, rate }, a different one each time around. null if they've nothing to say
//   StartCrap.voices.again(kind)  -> the same, for picking one that's already picked. null if they've nothing special to say
//   StartCrap.voices.move(kinds)  -> the same, for sending some of those kinds somewhere. All their lines are one list, and it goes around. If that's under LEAST, the rest are silences, where samples is null. null if they have none
//   StartCrap.voices.remark(name) -> the same, for something said during a level: 'scan' or 'along'
//   StartCrap.voices.warm()       gets them all ready, a little at a time, so nobody has to wait for one
// Dinosaurs growl, snarl, chirp, and boom. Robots whine and whir, and one of them can talk. Humans who haven't been recorded say nothing.
StartCrap.voices = (() => {
  const RATE = 16000, TAU = Math.PI * 2, { sin, exp, min, max, random, floor, abs, tanh } = Math;
  const make = (seconds, f) => { const out = new Float32Array(floor(seconds * RATE)); for (let i = 0; i < out.length; i++) out[i] = f(i / RATE, i / out.length); return out; };      // f(time, how far along, 0 to 1)
  const noise = () => random() * 2 - 1;
  const swell = (k, a, b) => min(1, k / a, (1 - k) / b);                        // in over the first a of it, out over the last b
  // A curve through [when, what], for pitches and such
  const curve = (...points) => k => { let i = 1; while (i < points.length - 1 && k > points[i][0]) i++; const [a, x] = points[i - 1], [b, y] = points[i], q = max(0, min(1, (k - a) / (b - a))); return x + (y - x) * q; };
  // It rings at one pitch, like a throat or a mouth does. The pitch can move
  function ring(wide) { let p = 0, q = 0; return (x, pitch, w = wide) => { const c = -exp(-TAU * w / RATE), b = 2 * exp(-Math.PI * w / RATE) * Math.cos(TAU * pitch / RATE), y = (1 - b - c) * x + b * p + c * q; q = p; p = y; return y; }; }
  const soften = pitch => { let y = 0; const k = 1 - exp(-TAU * pitch / RATE); return x => (y += k * (x - y)); };      // only what's below that pitch
  const sharpen = pitch => { const low = soften(pitch); return x => x - low(x); };                                          // and only what's above
  const turning = () => { let p = 0; return pitch => (p += pitch / RATE, p -= floor(p)); };                                 // 0 to 1, that many times a second
  const wander = (often, much) => { let at = 0, to = 0, n = 0; return () => { if (--n < 0) { to = noise() * much; n = RATE / often; } return (at += (to - at) * often * 4 / RATE); }; };
  // Everything ends up about as loud: by how strong it is overall, not by its tallest spike
  function level(out, loud = 0.2) { let t = 0, n = 0; for (const x of out) if (abs(x) > 1e-4) { t += x * x; n++; } const k = loud / Math.sqrt(t / max(1, n)); return out.map(x => tanh(x * k * 1.1) * 0.9); }

  // ---- talking ----
  // The sounds of English: how the mouth rings (three pitches), how long, and what kind it is. air: how much hiss, around which pitch, and how wide
  const VOWELS = { IY: [280, 2250, 2950], IH: [400, 1950, 2550], EH: [550, 1800, 2500], AE: [680, 1700, 2450], AA: [740, 1120, 2450], AO: [650, 1000, 2500], UH: [450, 1050, 2250], UW: [320, 1350, 2300], AH: [650, 1220, 2450], ER: [480, 1330, 1680], AW: [690, 1010, 2700] };
  const GLIDES = { W: [300, 650, 2200], Y: [270, 2200, 3000], R: [330, 1100, 1450], L: [360, 1050, 2800], LL: [540, 840, 2880], M: [260, 950, 2200], N: [270, 1650, 2600], NG: [270, 2100, 2700] };
  const AIR = { S: [0.26, 5200, 1600, 0.115], Z: [0.12, 5200, 1600, 0.08, 1], SH: [0.3, 2600, 900, 0.115], F: [0.1, 3800, 4000, 0.1], V: [0.05, 3400, 4000, 0.06, 1], TH: [0.09, 4600, 4000, 0.09], DH: [0.04, 3600, 4000, 0.045, 1] };
  const STOPS = { P: [900, 700], B: [800, 700, 1], T: [4200, 1800], D: [3800, 1800, 1], K: [2000, 700], G: [1900, 700, 1] };
  // says: sounds with spaces between. a number after a vowel makes it longer. a dot is a pause. tune: how the voice's pitch goes, next to its usual. -> samples, before the radio
  function talk(says, usual, tune, quick = 1.25) {
    const track = [], put = (seconds, mouth, voice, breath, air = 0, about = 3000, wide = 2000) => { for (let i = 0, n = Math.round(seconds / quick * 200); i < n; i++) track.push([...(mouth || [0, 0, 0]), voice, breath, air, about, wide]); };
    const list = says.split(' ').map(s => { const [, name, long] = s.match(/^([A-Z.]+)(\d*)$/); return { name, long: long ? +long / 10 : 1 }; });
    const near = i => { for (const j of [i + 1, i - 1, i + 2, i - 2]) { const at = list[j] && (VOWELS[list[j].name] || GLIDES[list[j].name]); if (at) return at; } return VOWELS.AH; };
    list.forEach(({ name, long }, i) => {
      if (name === '.') put(0.09 * long, near(i), 0, 0);
      else if (VOWELS[name]) put(0.13 * long, VOWELS[name], 1, 0.02);
      else if (GLIDES[name]) put(0.07 * long, GLIDES[name], 'MNG'.includes(name[0]) ? 0.45 : 0.75, 0);
      else if (name === 'TT') { const m = [420, 1700, 2750]; put(0.015, m, 0.3, 0); put(0.05 * long, m, 0, 0); put(0.01, m, 0, 0, 0.12, 4200, 1800); put(0.03, m, 0, 0.03, 0.02, 4200, 1800); }      // a soft one, for the end of a word
      else if (name === 'HH') put(0.08 * long, near(i), 0, 0.5);
      else if (AIR[name]) { const [much, about, wide, seconds, voiced] = AIR[name]; put(seconds * long, near(i), voiced ? 0.4 : 0, 0, much, about, wide); }
      else { const [about, wide, voiced] = STOPS[name], m = near(i); put(voiced ? 0.045 : 0.065, [220, m[1], m[2]], voiced ? 0.12 : 0, 0); put(0.012, m, 0, 0, 0.4, about, wide); if (!voiced) put(0.035, m, 0, 0.3, 0.03, about, wide); }
    });
    put(0.05, near(list.length), 0, 0);
    const now = [...track[0]], cycle = turning(), shaky = wander(9, 0.025), mouth = [70, 90, 130, 250].map(ring), hiss = ring(1000), edge = sharpen(120), bright = sharpen(2600); let before = 0;
    return make(track.length / 200, (t, k) => {
      const to = track[min(track.length - 1, floor(t * 200))];
      for (let i = 0; i < 3; i++) now[i] += (to[i] - now[i]) * 0.0045;      // the mouth takes a moment to get there
      for (let i = 3; i < 6; i++) now[i] += (to[i] - now[i]) * 0.02;
      const p = cycle(usual * tune(k) * (1 + shaky())), open = p < 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * p / 0.4) : p < 0.56 ? Math.cos(Math.PI / 2 * (p - 0.4) / 0.16) : 0, buzz = (open - before) * 9; before = open;
      let x = buzz * now[3] + noise() * now[4] * 0.5; for (let i = 0; i < 4; i++) x = mouth[i](x, i < 3 ? now[i] : 3500);
      return edge((x + bright(x) * 8) * 2.2 + hiss(noise(), min(7000, to[6]), to[7]) * now[5] * 0.8);
    });
  }
  // Out of a small speaker, for a robot
  const speaker = voice => { const high = sharpen(200), low = soften(5000); return level(voice.map(x => low(high(x))), 0.17); };
  // Not used in the game, only in dev-assets/listen.html: Chris liked the humans better without it. Through an old radio: a click, thin and overdriven sound, crackle all the way through, and a burst of static when they let go of the button
  // much: how bad the radio is. 1 is as bad as it gets
  function radio(voice, much = 0.4) {
    const lead = 0.09, tail = 0.17, n = voice.length / RATE, low = soften(4200), low2 = soften(4200), high = sharpen(300), high2 = sharpen(300), hush = sharpen(900), loud = level(voice, 0.3); let pop = 0;
    return level(make(lead + n + tail, t => {
      const at = floor((t - lead) * RATE), said = at >= 0 && at < loud.length ? loud[at] : 0, end = t - lead - n;
      if (random() < 0.0011) pop = noise() * 0.7; pop *= 0.8;
      const fuzz = noise() * (t < 0.03 ? 0.2 + 0.3 * much : end > 0 ? (0.2 + 0.35 * much) * exp(-end * 14) : 0.035 * much) + (end < 0 ? pop * 0.35 * much : 0);
      return low2(low(high2(high(tanh(said * (1 + 1.2 * much)) + hush(fuzz)))));
    }), 0.17);
  }

  // ---- animals ----
  // A throat. pitch, open (how it rings), and rough (how much it rattles) are curves. breath: how much of it is air
  function throat(seconds, { pitch, open, rough = 0.5, rattle = 28, breath = 0.3, shape = k => swell(k, 0.08, 0.35), wide = 160 }) {
    const cycle = turning(), beat = turning(), shaky = wander(30, 0.09), slip = wander(14, 0.3), a = ring(wide), b = ring(wide * 1.4), c = ring(wide * 2.4);
    return make(seconds, (t, k) => {
      const p = cycle(pitch(k) * (1 + shaky())), gate = 1 - rough * (0.5 + 0.5 * sin(TAU * beat(rattle * (1 + slip())))), x = ((1 - 2 * p) * (1 - breath) + noise() * breath) * gate, o = open(k);
      return (a(x, o) + b(x, o * 2.1) * 0.7 + c(x, min(6500, o * 4.2)) * 0.45) * shape(k);
    });
  }
  const chirp = (seconds, pitch, trill = 0, much = 0) => { const p = turning(), q = turning(); return make(seconds, (t, k) => { const a = TAU * p(pitch(k) * (1 + much * sin(TAU * q(trill)))); return (sin(a) + 0.35 * sin(a * 2) + 0.12 * sin(a * 3) + noise() * 0.05) * swell(k, 0.12, 0.4); }); };
  function join(...parts) { const n = max(...parts.map(([at, s]) => floor(at * RATE) + s.length)), out = new Float32Array(n); for (const [at, s, loud = 1] of parts) { const from = floor(at * RATE); s.forEach((x, i) => { out[from + i] += x * loud; }); } return out; }
  // Big enough to come back off the buildings. The very lowest part is held down, since small speakers can't play it
  function far(s, back = [[0.11, 0.4], [0.23, 0.25], [0.37, 0.14]]) { const thin = sharpen(220), thinner = sharpen(220); s = s.map(x => thinner(thin(x))); const low = soften(900), dull = s.map(x => low(x)); return join([0, s], ...back.map(([at, loud]) => [at, dull, loud])); }
  // The biggest one: very low, with enough above it to hear on a small speaker
  const boom = (seconds, pitch) => { const p = turning(), a = ring(60), b = ring(90), c = ring(140), flutter = turning(); return make(seconds, (t, k) => { const q = p(pitch(k)), x = (q < 0.3 ? sin(q / 0.3 * Math.PI) : -0.25) * (0.8 + 0.2 * sin(TAU * flutter(11))) + noise() * 0.05; return (a(x, 230) * 0.7 + b(x, 430) + c(x, 760) * 0.7 + sin(TAU * q) * 0.12) * swell(k, 0.18, 0.45); }); };

  // ---- machines ----
  // An electric motor and its gears. speed: how fast it turns, as a curve
  const servo = (seconds, speed, whine = 0.35) => { const m = turning(), g = turning(), h = turning(), body = ring(500), shaky = wander(40, 0.02); return make(seconds, (t, k) => { const s = speed(k) * (1 + shaky()), a = m(s), teeth = g(s * 5.03), high = h(s * 9.1); return (body((1 - 2 * a) * 0.7 + (teeth < 0.5 ? 0.5 : -0.5), 1500) * 1.3 + sin(TAU * teeth) * 0.3 + sin(TAU * high) * whine + noise() * 0.06) * swell(k, 0.06, 0.12) * min(1, s / 90); }); };
  const whine = (seconds, pitch, others = [1, 1.013, 0.988]) => { const p = others.map(turning); return make(seconds, (t, k) => others.reduce((sum, o, i) => sum + sin(TAU * p[i](pitch(k) * o)), 0) / others.length * swell(k, 0.15, 0.3)); };

  const lines = {
    compy: [
      () => join([0, chirp(0.09, curve([0, 1900], [1, 3100]))], [0.12, chirp(0.08, curve([0, 2100], [1, 3400]))], [0.23, chirp(0.16, curve([0, 3300], [0.4, 2500], [1, 1700]), 45, 0.06)]),
      () => join([0, chirp(0.3, curve([0, 2300], [0.5, 2900], [1, 2100]), 32, 0.13)], [0.33, chirp(0.08, curve([0, 2400], [1, 3600]))]),
      () => join([0, chirp(0.07, curve([0, 3300], [1, 2200]))], [0.1, chirp(0.07, curve([0, 3400], [1, 2300]))], [0.2, chirp(0.07, curve([0, 3600], [1, 2400]))], [0.32, throat(0.22, { pitch: curve([0, 700], [1, 420]), open: () => 1500, rattle: 50, breath: 0.4 }), 0.8])],
    velociraptor: [
      () => throat(0.75, { pitch: curve([0, 150], [0.3, 260], [1, 120]), open: curve([0, 500], [0.35, 1050], [1, 520]), rough: 0.75, rattle: 34, breath: 0.45 }),      // a snarl
      () => join([0, throat(0.4, { pitch: curve([0, 130], [1, 170]), open: () => 600, rough: 0.9, rattle: 24, breath: 0.35 })], [0.36, throat(0.42, { pitch: curve([0, 500], [0.25, 980], [1, 430]), open: curve([0, 1100], [0.3, 1700], [1, 900]), rough: 0.35, rattle: 60, breath: 0.3 }), 0.9]),
      () => join([0, throat(0.16, { pitch: () => 210, open: curve([0, 900], [1, 600]), rough: 0.6, breath: 0.6 })], [0.2, throat(0.55, { pitch: curve([0, 190], [0.2, 300], [1, 110]), open: curve([0, 700], [0.3, 1200], [1, 450]), rough: 0.8, rattle: 30, breath: 0.5 })])],
    dilophosaurus: [
      () => join([0, chirp(0.2, curve([0, 900], [0.6, 1500], [1, 1250]), 24, 0.08)], [0.2, throat(0.55, { pitch: curve([0, 240], [1, 150]), open: curve([0, 1300], [1, 700]), rough: 0.85, rattle: 40, breath: 0.35 })]),      // a hoot, then a rattle
      () => throat(0.7, { pitch: curve([0, 170], [0.4, 220], [1, 160]), open: curve([0, 1700], [0.5, 2500], [1, 1500]), rough: 0.7, rattle: 46, breath: 0.85, wide: 420 }),      // mostly hiss
      () => join([0, chirp(0.13, curve([0, 1000], [1, 1650]))], [0.17, chirp(0.13, curve([0, 1000], [1, 1750]))], [0.35, throat(0.4, { pitch: curve([0, 200], [1, 120]), open: () => 850, rough: 0.9, rattle: 32, breath: 0.3 })])],
    brachiosaurus: [
      () => far(boom(1.1, curve([0, 62], [0.4, 98], [1, 58]))),
      () => far(join([0, boom(0.5, curve([0, 70], [1, 88]))], [0.55, boom(0.9, curve([0, 105], [0.3, 112], [1, 56]))])),
      () => far(throat(1.2, { pitch: curve([0, 58], [0.5, 92], [1, 50]), open: curve([0, 240], [0.5, 430], [1, 230]), rough: 0.45, rattle: 16, breath: 0.12, shape: k => swell(k, 0.2, 0.45), wide: 90 }))],
    mule: [
      () => join([0, servo(0.26, curve([0, 40], [0.2, 260], [0.85, 270], [1, 60]))], [0.3, servo(0.4, curve([0, 40], [0.15, 360], [0.8, 340], [1, 50]))]),
      () => join([0, servo(0.7, curve([0, 50], [0.5, 420], [0.7, 400], [1, 60]))], [0.1, whine(0.62, curve([0, 1800], [0.7, 4600], [1, 4400])), 0.12]),
      () => join([0, servo(0.13, curve([0, 120], [1, 300]))], [0.17, servo(0.13, curve([0, 120], [1, 300]))], [0.36, servo(0.36, curve([0, 330], [0.6, 240], [1, 50]))])],
    drone: [
      () => join([0, whine(0.8, curve([0, 1500], [0.45, 3900], [1, 3700]))], [0, servo(0.8, curve([0, 90], [0.45, 235], [1, 215]), 0.1), 0.1]),      // spinning up
      () => join([0, whine(0.32, curve([0, 3100], [1, 4300]))], [0.3, whine(0.45, curve([0, 4300], [0.3, 3300], [1, 3500]))], [0, servo(0.75, () => 210, 0.1), 0.1]),
      () => join([0, whine(0.7, k => 3400 + 380 * sin(k * TAU * 3))], [0, servo(0.7, k => 200 + 24 * sin(k * TAU * 3), 0.1), 0.1])],
  };
  const unpack = data => { const s = atob(data); return Float32Array.from({ length: s.length }, (_, i) => { const v = s.charCodeAt(i) / 127.5 - 1; return Math.sign(v) * (256 ** abs(v) - 1) / 255; }); };
  const LEAST = 3;                                 // how long a list of lines for moving is, at least, so one line doesn't come every time
  const moves = {};                                                                 // for being sent somewhere. like lines
  const recorded = (who, n) => unpack(StartCrap.recordings[who][n][1]);
  for (const [who, list] of Object.entries(StartCrap.recordings)) for (const [when, into] of [['pick', lines], ['move', moves]]) { const some = list.flatMap(([, , at], n) => (at === when ? [() => recorded(who, n)] : [])); if (some.length) into[who] = some; }
  // SHALL WE PLAY A GAME?
  const special = { mule: () => speaker(talk('SH AH6 L12 W12 IY8 P L12 EH6 IH4 IY6 AH5 G EH6 IH4 IY6 M14', 100, curve([0, 1.08], [0.6, 1], [1, 0.92]), 0.87)) };
  // What a drone at work says to whoever's in its light. They're higher than MULE, and bored
  const remarks = {
    scan: () => speaker(talk('HH10 AW14 LL11 TT8 .50 S11 K EH4 AE7 N11 IH5 NG11', 135, curve([0, 1.12], [0.3, 1], [1, 0.95]), 1)),      // HALT! ... SCANNING ...
    along: () => speaker(talk('M25 UW14 V22 IH5 L13 AO14 NG20', 135, curve([0, 1.05], [1, 1]), 0.82)),      // MOVE ALONG
  };
  const made = {}, turns = {}, sound = (id, make) => ({ samples: made[id] = made[id] || make(), rate: RATE }), clip = (kind, n) => sound(kind + n, () => level(lines[kind][n]()));
  function next(kind) { if (!lines[kind]) return null; const n = turns[kind] === undefined ? 0 : (turns[kind] + 1) % lines[kind].length; turns[kind] = n; return clip(kind, n); }
  let orders = 0, group = '', spot = 0; const used = {};      // used: when each of the lines for moving was last said
  function move(kinds) {
    const some = Object.keys(moves).filter(kind => kinds.includes(kind)), all = some.flatMap(kind => moves[kind].map((make, n) => ({ id: kind + '-move' + n, make }))), real = all.length; if (!real) return null;
    while (all.length < LEAST) all.push(null);
    // Other kinds than last time start with whichever line hasn't been said for the longest. After that it's straight through the list
    if (some.join() === group) spot = (spot + 1) % all.length; else { group = some.join(); spot = 0; for (let n = 1; n < real; n++) if ((used[all[n].id] || 0) < (used[all[spot].id] || 0)) spot = n; }
    if (!all[spot]) return { samples: null, rate: RATE };
    const { id, make } = all[spot]; used[id] = ++orders; return sound(id, () => level(make()));
  }
  const again = kind => special[kind] ? sound(kind, special[kind]) : null;
  const remark = name => sound(name, remarks[name]);
  function warm() { const todo = [...[0, 1, 2].flatMap(n => Object.keys(lines).filter(kind => lines[kind][n]).map(kind => () => clip(kind, n))), ...Object.keys(special).map(kind => () => again(kind)), ...Object.keys(remarks).map(name => () => remark(name))]; (function some() { if (todo.length && StartCrap.recordings) { todo.shift()(); setTimeout(some, 40); } })(); }
  return { next, again, move, remark, warm, kinds: Object.keys(lines), talk, radio, recorded, level, speaker, RATE };
})();
