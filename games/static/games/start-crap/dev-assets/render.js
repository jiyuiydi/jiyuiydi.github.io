'use strict';
// Step 2: shrinks the vector art to pixel art, and writes what the game loads: ../sprites.js. Also preview/*.png, to look at.
//   node render.js
// It remembers pictures that haven't changed (in the system's temp folder), so only the first time is slow.
// Needs Node, and Edge or Chrome, which it runs unseen to turn SVG into pixels. Nothing to install. BROWSER=path picks another one.
//
// Each picture is painted large, averaged down, sharpened a little, given hard edges, and matched to one palette of 256 colors,
// the way StarCraft's art was: 32 x 32 tiles, 256 colors.
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), zlib = require('zlib'), crypto = require('crypto'), { spawn } = require('child_process');
const SHARP = 0.55, SHADE = 105, COLORS = 254;       // SHADE: how dark shadows are, out of 255. two of the 256 are taken: nothing, and shadow
const here = (...p) => path.join(__dirname, ...p), started = Date.now();

const jobs = [];
for (const p of [...require('./ground'), ...require('./city')]) {
  const svg = fs.readFileSync(here('svg', p.id + '.svg'), 'utf8');
  jobs.push({ ...meta(p), layer: 'art', big: 12, svg: p.shadow ? svg.replace('<g id="shadow">', '<g id="shadow" display="none">') : svg });
  if (p.shadow) jobs.push({ ...meta(p), layer: 'shadow', big: 4, svg: svg.replace('<g id="art">', '<g id="art" display="none">') });
}
for (const p of fs.existsSync(here('units.js')) ? require('./units') : []) {
  const wrap = inside => `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="${-p.ox} ${-p.oy} ${p.w} ${p.h}">${inside}</svg>`, { art, shadow } = p.make();
  jobs.push({ ...meta(p), layer: 'art', big: 7, svg: wrap(art) });
  if (shadow) jobs.push({ ...meta(p), layer: 'shadow', big: 4, svg: wrap(shadow) });
}
function meta({ id, sheet, w, h, ox, oy, flat, block }) { return { id, sheet, w, h, ox, oy, flat, block }; }

const memory = path.join(os.tmpdir(), 'start-crap-pictures'), todo = [];
fs.mkdirSync(memory, { recursive: true });
for (const j of jobs) {
  j.file = path.join(memory, crypto.createHash('sha1').update([j.w, j.h, j.big, j.svg].join()).digest('hex'));
  if (fs.existsSync(j.file)) { const b = fs.readFileSync(j.file); j.px = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); if (j.px.length !== j.w * j.h * 4) todo.push(j); } else todo.push(j);
}
console.log(todo.length + ' of ' + jobs.length + ' pictures to paint');

// Runs in the browser: paint it big, then average each square of pixels into one
const page = `<script>
const wait = n => new Promise(r => setTimeout(r, n));
async function work() {
  for (;;) {
    const reply = await fetch('/job'); if (reply.status === 204) break;
    const { n, w, h, big, svg } = await reply.json(), img = new Image(), url = URL.createObjectURL(new Blob([svg.replace(/width="[\\d.]+" height="[\\d.]+"/, 'width="' + w * big + '" height="' + h * big + '"')], { type: 'image/svg+xml' }));
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const c = document.createElement('canvas'); c.width = w * big; c.height = h * big;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); URL.revokeObjectURL(url);
    const d = g.getImageData(0, 0, c.width, c.height).data, out = new Float32Array(w * h * 4);
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) { const a = d[i + 3]; if (!a) continue; const o = ((y / big | 0) * w + (x / big | 0)) * 4; out[o] += d[i] * a; out[o + 1] += d[i + 1] * a; out[o + 2] += d[i + 2] * a; out[o + 3] += a; }
    for (let o = 0; o < out.length; o += 4) { const a = out[o + 3]; if (a) { out[o] /= a; out[o + 1] /= a; out[o + 2] /= a; out[o + 3] = a / (big * big * 255); } }
    await fetch('/done?' + n, { method: 'POST', body: out.buffer });
  }
}
Promise.all([work(), work(), work(), work()]).then(() => fetch('/end'), e => fetch('/fail?' + encodeURIComponent(e && e.message || 'an SVG would not load')));
</script>`;

const places = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
const browser = places.find(p => p && fs.existsSync(p));
if (!browser) { console.error('No Edge or Chrome found. Set BROWSER to one.'); process.exit(1); }
let next = 0, child;
const server = http.createServer((q, s) => {
  if (q.url === '/') { s.setHeader('Content-Type', 'text/html'); s.end(page); return; }
  if (q.url === '/job') { if (next >= todo.length) { s.writeHead(204).end(); return; } const { w, h, big, svg } = todo[next]; s.end(JSON.stringify({ n: next++, w, h, big, svg })); return; }
  if (q.url.startsWith('/done')) { const parts = []; q.on('data', d => parts.push(d)); q.on('end', () => { const b = Buffer.concat(parts), j = todo[+q.url.split('?')[1]]; fs.writeFileSync(j.file, b); j.px = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); s.end(); }); return; }
  s.end();
  if (q.url === '/end' || q.url.startsWith('/fail')) { child.kill(); server.close(); server.closeAllConnections(); if (q.url === '/end') finish(); else { console.error(decodeURIComponent(q.url)); process.exitCode = 1; } }
});
if (!todo.length) finish(); else server.listen(0, '127.0.0.1', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'start-crap-'));
  child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + home, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
  child.on('exit', () => setTimeout(() => { try { fs.rmSync(home, { recursive: true, force: true }); } catch (e) { } }, 1500));
});

function sharpen({ w, h, px }) {
  const out = px.slice(), at = (x, y, k) => { const o = (Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))) * 4; return px[o + 3] > 0.3 ? px[o + k] : null; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0, o = (y * w + x) * 4; k < 3; k++) {
    let sum = 0; const me = px[o + k];
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const v = at(x + i, y + j, k); sum += v === null ? me : v; }
    out[o + k] = Math.max(0, Math.min(255, me + (me - sum / 4) * SHARP));
  }
  return out;
}
// The 254 colors that suit all of it best: split the biggest range of colors in two, over and over, then settle
function makePalette(samples) {
  const span = box => { let best = [0, 0]; for (let k = 0; k < 3; k++) { let a = 255, b = 0; for (const s of box) { if (s[k] < a) a = s[k]; if (s[k] > b) b = s[k]; } if (b - a > best[0]) best = [b - a, k]; } return best; };
  const boxes = [{ list: samples, s: span(samples) }];
  while (boxes.length < COLORS) {
    let i = 0; boxes.forEach((b, n) => { if (b.list.length > 1 && b.s[0] * Math.cbrt(b.list.length) > boxes[i].s[0] * Math.cbrt(boxes[i].list.length)) i = n; });
    const { list, s: [, k] } = boxes[i]; list.sort((p, q) => p[k] - q[k]); const half = list.length >> 1, a = list.slice(0, half), b = list.slice(half);
    boxes.splice(i, 1, { list: a, s: span(a) }, { list: b, s: span(b) });
  }
  let colors = boxes.map(({ list }) => [0, 1, 2].map(k => list.reduce((t, p) => t + p[k], 0) / list.length));
  for (let round = 0; round < 4; round++) {
    const sums = colors.map(() => [0, 0, 0, 0]); for (const p of samples) { const t = sums[near(colors, p)]; t[0] += p[0]; t[1] += p[1]; t[2] += p[2]; t[3]++; }
    colors = colors.map((c, i) => sums[i][3] ? sums[i].slice(0, 3).map(v => v / sums[i][3]) : c);
  }
  return colors.map(c => c.map(Math.round));
}
function near(colors, [r, g, b]) { let best = 1e9, at = 0; for (let i = 0; i < colors.length; i++) { const c = colors[i], d = 2 * (c[0] - r) ** 2 + 4 * (c[1] - g) ** 2 + 3 * (c[2] - b) ** 2; if (d < best) { best = d; at = i; } } return at; }

function png(w, h, index, palette) {                 // color 0 is nothing, 1 is shadow
  const crc = b => { let c = ~0; for (const n of b) { c ^= n; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (name, data) => { const b = Buffer.alloc(data.length + 12); b.writeUInt32BE(data.length); b.write(name, 4); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, data.length + 8)), data.length + 8); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 3;
  const rows = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) Buffer.from(index.buffer, index.byteOffset + y * w, w).copy(rows, y * (w + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from([0, 0, 0, 0, 0, 0, ...palette.flat()])), chunk('tRNS', Buffer.from([0, SHADE])), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

function finish() {
  const art = jobs.filter(j => j.layer === 'art'), shades = new Map(jobs.filter(j => j.layer === 'shadow').map(j => [j.id, j])), samples = [], count = {};
  for (const j of art) { j.px = sharpen(j); count[j.sheet] = (count[j.sheet] || 0) + j.w * j.h; }
  for (const j of art) { const step = Math.max(1, Math.round(count[j.sheet] / 22000)); for (let i = 0; i < j.w * j.h; i += step) if (j.px[i * 4 + 3] > 0.5) samples.push([...j.px.subarray(i * 4, i * 4 + 3)]); }
  const palette = makePalette(samples), known = new Map();
  const color = p => { const key = (p[0] | 0) << 16 | (p[1] | 0) << 8 | p[2] | 0; if (!known.has(key)) known.set(key, near(palette, p) + 2); return known.get(key); };
  for (const j of art) { j.index = new Uint8Array(j.w * j.h); for (let i = 0; i < j.index.length; i++) if (j.px[i * 4 + 3] > 0.5) j.index[i] = color(j.px.subarray(i * 4, i * 4 + 3)); }
  for (const [id, j] of shades) { j.index = new Uint8Array(j.w * j.h); for (let i = 0; i < j.index.length; i++) if (j.px[i * 4 + 3] > 0.4) j.index[i] = 1; }

  // Pack each sheet, tallest first, in rows. A picture's shadow is a picture of its own, named with a ~
  const sheets = {}, frames = {}, props = {};
  fs.mkdirSync(here('preview'), { recursive: true });
  for (const name of new Set(art.map(j => j.sheet))) {
    const list = art.filter(j => j.sheet === name).flatMap(j => shades.has(j.id) ? [j, { ...shades.get(j.id), id: '~' + j.id }] : [j]).map(trim).filter(Boolean).sort((a, b) => b.h - a.h);
    const wide = Math.max(512, ...list.map(j => j.w)); let x = 0, y = 0, tall = 0;
    for (const j of list) { if (x + j.w > wide) { x = 0; y += tall; tall = 0; } j.x = x; j.y = y; x += j.w; tall = Math.max(tall, j.h); }
    const high = y + tall, index = new Uint8Array(wide * high);
    for (const j of list) { for (let v = 0; v < j.h; v++) index.set(j.index.subarray(v * j.w, (v + 1) * j.w), (j.y + v) * wide + j.x); frames[j.id] = [name, j.x, j.y, j.w, j.h, j.ox, j.oy]; if (j.block || j.flat) props[j.id] = { ...(j.block || {}), ...(j.flat ? { flat: true } : {}) }; }
    const file = png(wide, high, index, palette); sheets[name] = 'data:image/png;base64,' + file.toString('base64');
    fs.writeFileSync(here('preview', name + '.png'), file); console.log(name + ': ' + list.length + ' pictures, ' + wide + ' x ' + high + ', ' + Math.round(file.length / 1024) + ' KB');
  }
  const lines = o => '{\n' + Object.entries(o).map(([k, v]) => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n  }';
  fs.writeFileSync(here('..', 'sprites.js'), `'use strict';\n// Made by dev-assets/render.js. Don't change it by hand: change the drawings there, and render them again.\n// frames: name -> [sheet, x, y, w, h, and how far in its own (0, 0) is]. ~name is its shadow. props: what gets in the way\nStartCrap.sprites = {\n  sheets: ${lines(sheets)},\n  props: ${lines(props)},\n  frames: ${lines(frames)},\n};\n`);
  console.log('sprites.js, ' + Math.round(fs.statSync(here('..', 'sprites.js')).size / 1024) + ' KB, in ' + ((Date.now() - started) / 1000).toFixed(0) + ' s');
}
function trim(j) {                                   // cut away the empty edges
  let x0 = j.w, y0 = j.h, x1 = -1, y1 = -1;
  for (let y = 0; y < j.h; y++) for (let x = 0; x < j.w; x++) if (j.index[y * j.w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, index = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) index.set(j.index.subarray((y + y0) * j.w + x0, (y + y0) * j.w + x0 + w), y * w);
  return { ...j, w, h, index, ox: j.ox - x0, oy: j.oy - y0 };
}
