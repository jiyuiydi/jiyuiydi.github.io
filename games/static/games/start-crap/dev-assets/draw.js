'use strict';
// Step 1: draws the vector art, one large SVG file for each picture, into svg/.
//   node draw.js            everything
//   node draw.js mart car   only those whose names start with these
// It overwrites those files, so an SVG that was changed by hand should be left out, or the change made in the drawing code.
const fs = require('fs'), path = require('path'), { fresh } = require('./lib');
const SIZE = 16;                                     // how many units of the drawing make one pixel of the game: a 32-pixel tile is 512
const only = process.argv.slice(2), out = path.join(__dirname, 'svg');
fs.mkdirSync(out, { recursive: true });
let many = 0, bytes = 0;
for (const p of [...require('./ground'), ...require('./city')]) {
  if (only.length && !only.some(n => p.id.startsWith(n))) continue;
  fresh();
  const art = p.art(), shadow = p.shadow ? `<g id="shadow">${p.shadow()}</g>\n` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w * SIZE}" height="${p.h * SIZE}" viewBox="${-p.ox} ${-p.oy} ${p.w} ${p.h}">\n${shadow}<g id="art">${art}</g>\n</svg>\n`;
  fs.writeFileSync(path.join(out, p.id + '.svg'), svg); many++; bytes += svg.length;
}
console.log(many + ' drawings, ' + (bytes / 1e6).toFixed(1) + ' MB');
