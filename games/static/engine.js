'use strict';
// The loop, input, sound, and the stack of scenes.
//
// A scene is any object with:
//   pixel(w, h)            how many real pixels wide one of its art pixels is, for a w x h screen
//   draw(g, W, H)          paints itself on its own W x H layer of art pixels
//   update(dt)             optional, 60 times a second, only while it is on top
//   idle(dt)               optional, 60 times a second while something else is on top
//   pointer(type, x, y, id) optional, type is down, move or up, in its art pixels
//   wheel(by)              optional, the mouse wheel: below 0 is up
//   still                  optional: true if everything below it stops completely, such as when the game is paused
// A scene on top of another (the cabinet close-up) leaves the lower one visible wherever it is transparent.

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w); c.height = Math.max(1, h);
  return c;
}

// What the player does with their hands. There are only six things: four directions, 'action' (the primary button: interact, choose, go on) and 'fire' (the
// secondary one: thoughts, the bag). 'cancel' is always Esc. Which key does each can be changed (settings.js), so anything on screen that names one asks here:
//   Input.name('action')      what's written on its key, such as Z
//   Input.pair('up', 'down')  two of them, such as UP AND DOWN
//   Input.ways                all four directions, such as ARROWS
//   Input.arrow('up')         is it an arrow key? then it can be drawn as one
//   Input.keys, Input.bind(keys)   the settings: { up, down, left, right, action, fire }, each { code, name }
//   Input.finger(id)          is that finger, or mouse button, still down? id is what pointer() got
//   Input.catch(f)            the next key goes to f(key, code) and does nothing else. key: { code, name }, or null if it can't be used for this
const Input = (() => {
  const ways = ['right', 'down', 'left', 'up'], ARROWS = { ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left', ArrowUp: 'up' };
  // These do the same thing they do in most games, for as long as they aren't set to something else
  const SPARE = { ...ARROWS, KeyD: 'right', KeyS: 'down', KeyA: 'left', KeyW: 'up', Enter: 'action', Space: 'action' };
  const NAMES = { Space: 'SPACE', Enter: 'ENTER', Tab: 'TAB', Backspace: 'BKSP', ShiftLeft: 'SHIFT', ShiftRight: 'R SHIFT', Semicolon: 'SEMI', Equal: 'EQUAL', BracketLeft: 'L BRACKET', BracketRight: 'R BRACKET', Backslash: 'SLANT', Backquote: 'TICK', IntlBackslash: 'SLANT', PageUp: 'PG UP', PageDown: 'PG DN', Home: 'HOME', End: 'END', Insert: 'INS', Delete: 'DEL',
    NumpadEnter: 'N ENTER', NumpadAdd: 'N+', NumpadSubtract: 'N-', NumpadMultiply: 'N*', NumpadDivide: 'N/', NumpadDecimal: 'N.' };
  const down = new Map(), hits = new Set(), fingers = new Set();          // key code -> name, in the order pressed
  let keys = {}, codes = {}, catcher = null;         // codes: key code -> what it does

  // What's written on a key. letter: what it types, since that depends on the keyboard
  function called(code, letter = '') {
    if (ARROWS[code]) return ARROWS[code].toUpperCase();
    if (/^Numpad\d$/.test(code)) return 'N' + code.slice(-1);
    if (NAMES[code]) return NAMES[code];
    if (/^[a-z0-9,./'-]$/i.test(letter)) return letter.toUpperCase();
    return /^(Key|Digit)/.test(code) ? code.slice(-1) : { Comma: ',', Period: '.', Slash: '/', Quote: "'", Minus: '-' }[code] || null;
  }
  const make = (code, letter) => { const name = called(code, letter); return name ? { code, name } : null; };
  function bind(to) {
    keys = to; codes = { ...SPARE, Escape: 'cancel' }; down.clear();
    for (const [name, { code }] of Object.entries(keys)) codes[code] = name;
  }
  bind({ up: make('ArrowUp'), down: make('ArrowDown'), left: make('ArrowLeft'), right: make('ArrowRight'), action: make('KeyZ'), fire: make('KeyX') });

  const input = {
    touch: matchMedia('(pointer: coarse)').matches, // which hints to show. follows whatever was used last
    held: name => [...down.values()].includes(name),
    hit: name => hits.has(name),
    direction: () => [...down.values()].filter(n => ways.includes(n)).pop() || ways.find(n => hits.has(n)),
    clear: () => hits.clear(),
    get keys() { return keys; }, bind, make,
    catch(f) { catcher = f; }, finger: id => fingers.has(id), fingers,
    name: name => keys[name].name, arrow: name => ARROWS[keys[name].code] === name,
    pair: (a, b) => keys[a].name + ' AND ' + keys[b].name,
    get ways() { const all = ['up', 'left', 'down', 'right']; return all.every(input.arrow) ? 'ARROWS' : all.map(input.name).join(all.every(n => input.name(n).length === 1) ? '' : ' '); },
  };
  addEventListener('keydown', e => {
    if (catcher && !e.repeat) { e.preventDefault(); const f = catcher; catcher = null; f(e.ctrlKey || e.metaKey || e.altKey ? null : make(e.code, e.key), e.code); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const name = codes[e.code];
    if (!name) return;
    e.preventDefault();
    if (e.repeat) return;
    input.touch = false;
    Sound.wake();
    down.set(e.code, name); hits.add(name);
  });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('blur', () => down.clear());
  document.addEventListener('visibilitychange', () => down.clear());
  return input;
})();

const Sound = (() => {
  let audio = null, on = true;
  const sleep = () => { if (audio && audio.state === 'running') audio.suspend(); };
  function wake(only) {                              // only: if there was sound already
    if (!audio) {
      if (only) return;
      try { audio = new AudioContext(); } catch (e) { return; }
    }
    if (audio.state === 'suspended') audio.resume();
  }
  function envelope(volume, seconds) {
    const v = audio.createGain(), t = audio.currentTime;
    v.gain.setValueAtTime(volume, t); v.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    v.connect(audio.destination);
    return v;
  }
  const ready = () => on && audio && audio.state === 'running';
  function tone(from, to, seconds, volume = 0.05, type = 'square') {
    if (!ready()) return;
    const o = audio.createOscillator(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + seconds);
    o.connect(envelope(volume, seconds)); o.start(); o.stop(t + seconds);
  }
  function hiss(seconds, volume = 0.05) {
    if (!ready()) return;
    const b = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate), d = b.getChannelData(0), s = audio.createBufferSource();
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    s.buffer = b; s.connect(envelope(volume, seconds)); s.start();
  }
  // Something already worked out, or recorded: numbers from -1 to 1, rate of them a second. -> call it to stop early
  function play(samples, rate, volume = 0.4) {
    if (!ready()) return () => {};
    const b = audio.createBuffer(1, samples.length, rate), s = audio.createBufferSource(), v = audio.createGain(); b.copyToChannel(samples, 0);
    v.gain.value = volume; s.buffer = b; s.connect(v); v.connect(audio.destination); s.start();
    return () => { const t = audio.currentTime; v.gain.setTargetAtTime(0, t, 0.012); s.stop(t + 0.08); };      // no click
  }
  // Oh no! Three voices going down. power: 0 to 1, how much of a shame it was
  function groan(power) { for (const [from, to, seconds] of [[230, 120, 0.8], [180, 98, 0.95], [275, 150, 0.65]]) tone(from, to, seconds + power * 0.3, 0.012 + power * 0.012, 'sawtooth'); }
  return { wake, sleep, tone, hiss, play, groan, get on() { return on; }, set on(is) { on = is; } };
})();

const Engine = (() => {
  const STEP = 1 / 60, HALF = 0.35, TAIL = 0.45;   // the static closes over the screen, then clears
  const canvas = document.getElementById('screen'), ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const stack = [], noise = makeCanvas(1, 1);
  let change = null, last = 0, owed = 0, next = 0;       // next: the coming frame, or 0 while stopped

  const top = () => stack[stack.length - 1];
  const set = scene => { stack.length = 0; stack.push(scene); };
  const push = scene => stack.push(scene);
  const pop = () => stack.pop();

  // Tune in to somewhere else: swap runs while the static hides everything.
  function tune(swap) {
    if (change) return;
    change = { t: 0, swap };
    Sound.hiss(HALF + TAIL, 0.04);
  }

  function update() {
    if (change) {
      change.t += STEP;
      if (change.swap && change.t >= HALF) { change.swap(); change.swap = null; }
      if (change.t >= HALF + TAIL) change = null;
    } else if (top()) {
      if (!stack.some(scene => scene.still)) for (const scene of stack.slice(0, -1)) if (scene.idle) scene.idle(STEP);
      if (top().update) top().update(STEP);
    }
    Input.clear();
  }

  function drawStatic(cover) {
    if (calm.matches) { ctx.fillStyle = `rgba(16,16,24,${cover})`; ctx.fillRect(0, 0, canvas.width, canvas.height); return; }
    const cell = Math.max(2, Math.round(Math.sqrt(canvas.width * canvas.height) / 300));
    const w = Math.ceil(canvas.width / cell), h = Math.ceil(canvas.height / cell);
    if (noise.width !== w || noise.height !== h) { noise.width = w; noise.height = h; }
    const g = noise.getContext('2d'), image = g.createImageData(w, h), px = new Uint32Array(image.data.buffer);
    for (let i = 0; i < px.length; i++) if (Math.random() < cover) { const v = 30 + Math.random() * 170 | 0; px[i] = 0xff000000 | (v + 8) << 16 | v << 8 | v; }
    g.putImageData(image, 0, 0);
    ctx.drawImage(noise, 0, 0, w * cell, h * cell);
  }

  function render() {
    const w = Math.round(canvas.clientWidth * devicePixelRatio), h = Math.round(canvas.clientHeight * devicePixelRatio);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#101018'; ctx.fillRect(0, 0, w, h);
    const still = stack.findIndex(scene => scene.still);      // what's below that keeps its last picture
    stack.forEach((scene, n) => {
      const px = scene.px = scene.pixel(w, h), W = Math.ceil(w / px), H = Math.ceil(h / px);
      const fits = scene.layer && scene.layer.width === W && scene.layer.height === H;
      if (fits && n < still) { ctx.drawImage(scene.layer, 0, 0, W * px, H * px); return; }
      if (!scene.layer) scene.layer = makeCanvas(W, H);
      if (!fits) { scene.layer.width = W; scene.layer.height = H; }
      const g = scene.layer.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, W, H);
      scene.draw(g, W, H);
      ctx.drawImage(scene.layer, 0, 0, W * px, H * px);
    });
    if (change) drawStatic(Math.min(1, change.t < HALF ? change.t / HALF : (HALF + TAIL - change.t) / (TAIL - 0.05)));
  }
  function frame(now) {
    owed = Math.min(owed + (now - last) / 1000, 0.1); last = now;
    while (owed >= STEP) { owed -= STEP; update(); }
    render();
    next = requestAnimationFrame(frame);
  }

  for (const [event, type] of [['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'], ['pointercancel', 'up']]) {
    canvas.addEventListener(event, e => {
      const scene = top(); if (type === 'down') Input.fingers.add(e.pointerId); else if (type === 'up') Input.fingers.delete(e.pointerId);
      if (type === 'down') Input.touch = e.pointerType !== 'mouse';
      if (type === 'down') { Sound.wake(); canvas.setPointerCapture(e.pointerId); }
      if (!scene || !scene.pointer || !scene.px || change && type === 'down') return;
      const k = devicePixelRatio / scene.px;
      scene.pointer(type, e.clientX * k, e.clientY * k, e.pointerId, e.pointerType === 'mouse' ? e.buttons : undefined);     // buttons: all that are down now. 1 left, 2 right
    });
  }
  canvas.addEventListener('wheel', e => { if (!change && top() && top().wheel) top().wheel(e.deltaY); }, { passive: true });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  function start(first) {
    first();
    change = { t: HALF, swap: null };              // the first picture comes out of static too
    run();
  }
  // Nothing at all runs while the page is hidden: no frames, no updates, no sound. It carries on from the same moment after.
  function run() {
    if (!next && !document.hidden) next = requestAnimationFrame(now => { last = now; frame(now); });
  }
  let slept = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(next); next = 0; slept = true; Sound.sleep(); }
    else if (slept) { slept = false; Sound.wake(true); run(); }
  });
  // For testing: run some updates right now and draw the result.
  function skip(updates) { while (updates-- > 0) update(); render(); }

  return { start, set, push, pop, tune, top, skip };
})();
