'use strict';
// The pictures on the title cards. They tell the backstory (see ../design.md). Each is put together from the same models and buildings as the game.
const fs = require('fs'), path = require('path'), { Model, quarterback, nurse, exterminator, forklift, mule, drone, dilophosaurus, tiny, velociraptor, brachiosaurus } = require('./units').models;
const W = 256, H = 152;
const rect = (x, y, w, h, c, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${more}/>`, poly = (points, c, more = '') => `<polygon points="${points}" fill="${c}" ${more}/>`, circle = (x, y, r, c, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`, line = (points, c, w, more = '') => `<polyline points="${points}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
// A model, standing with its feet at (x, y), k times as big, facing way: 0 is right, 4 is toward us, 8 is left
function stand(model, pose, x, y, k, way, { shade = 0.4, tip } = {}) { const m = Model(way, tip); model(pose, m); const { art, shadow } = m.done(); return `<g transform="translate(${x} ${y}) scale(${k})">${shade ? `<g opacity="${shade}">${shadow || ''}</g>` : ''}${art}</g>`; }
const prop = (id, x, y, k, more = '') => { const svg = fs.readFileSync(path.join(__dirname, 'svg', id + '.svg'), 'utf8'), art = svg.slice(svg.indexOf('<g id="art">'), svg.lastIndexOf('</svg>')); return `<g transform="translate(${x} ${y}) scale(${k})" ${more}>${art.replace('id="art"', '')}</g>`; };
const luck = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const bands = (y0, y1, colors) => colors.map((c, i) => rect(0, y0 + (y1 - y0) * i / colors.length, W, (y1 - y0) / colors.length + 0.5, c)).join('');
const spark = (x, y, r, c = '#ffffff') => [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 0.9 + 0.3, d = r * (i % 2 ? 0.6 : 1); return line(`${x},${y} ${x + Math.cos(a) * d},${y + Math.sin(a) * d}`, i % 2 ? '#ffe890' : c, 1.1); }).join('') + circle(x, y, 2.4, '#ffffff');

// 1. Humans create robots: a workshop up in a tower, back when there was still electricity to waste
function workshop() {
  const rnd = luck(4); let out = rect(0, 0, W, H, '#28303e');
  out += rect(14, 8, 128, 66, '#0c1226') + bands(8, 74, ['#0c1226', '#141c3a', '#20284c', '#343460']).replace(/x="0"/g, 'x="14"').replace(/width="256"/g, 'width="128"');      // the window, and the city all lit up
  for (let i = 0; i < 15; i++) { const x = 14 + i * 8.6, h = 18 + rnd() * 36, w = 8.6; out += rect(x, 74 - h, w, h, i % 2 ? '#1a2036' : '#222a44'); for (let y = 76 - h; y < 72; y += 4) for (let k = 0; k < 3; k++) if (rnd() < 0.55) out += rect(x + 1 + k * 2.5, y, 1.4, 2, rnd() < 0.7 ? '#ffd878' : '#8cd0ff'); }
  for (const x of [14, 56, 98, 140]) out += rect(x, 8, 3, 66, '#5a6474'); out += rect(12, 6, 133, 3, '#5a6474') + rect(12, 73, 133, 4, '#6a7484');
  // the plans, on the wall
  out += rect(156, 10, 88, 62, '#1c4c8c') + rect(158, 12, 84, 58, '#2460a8'); for (let i = 1; i < 9; i++) out += rect(158 + i * 9.4, 12, 0.5, 58, '#3c78c0'); for (let i = 1; i < 6; i++) out += rect(158, 12 + i * 9.7, 84, 0.5, '#3c78c0');
  const chalk = '#d8ecff'; out += line('176,34 218,34 218,46 176,46 176,34', chalk, 1.2) + line('186,34 186,28 210,28 210,34', chalk, 1.2) + circle(211, 31, 1.6, '#ff8a90') + [180, 188, 206, 214].map(x => line(`${x},46 ${x - 5},54 ${x + 1},63`, chalk, 1.2)).join('') + line('170,34 170,63', chalk, 0.7) + line('168,34 172,34', chalk, 0.7) + line('168,63 172,63', chalk, 0.7) + line('224,30 236,24', chalk, 0.7) + rect(228, 20, 11, 1, chalk) + rect(228, 22.4, 8, 1, chalk);
  out += bands(92, H, ['#3c4452', '#444c5a', '#4c5462', '#565e6c']); for (let i = -3; i < 12; i++) out += line(`${128 + (i - 4) * 26},92 ${128 + (i - 4) * 52},152`, '#363e4a', 0.8); out += rect(0, 90, W, 3, '#1c222c');
  // the bench at the back, with the next ones in line
  out += rect(150, 78, 100, 5, '#8a6a48') + rect(150, 83, 100, 2, '#5c4430') + rect(156, 85, 4, 18, '#5c4430') + rect(240, 85, 4, 18, '#5c4430');
  out += stand(drone, { up: -11.8 }, 176, 80, 1, 3, { shade: 0 }) + stand(drone, { up: -11.8 }, 222, 80, 1, 5, { shade: 0 });
  // the stand it's being built on
  out += `<ellipse cx="128" cy="130" rx="60" ry="17" fill="#20262e"/><ellipse cx="128" cy="126" rx="60" ry="17" fill="#79828e"/><ellipse cx="128" cy="126" rx="54" ry="14" fill="#5c6470"/>`;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; out += circle(128 + Math.cos(a) * 57, 126 + Math.sin(a) * 15.6, 1.2, '#ffcf5a'); }
  out += stand(mule, { charge: 0.8 }, 128, 129, 2.3, 3) + spark(158, 92, 13);
  out += stand(exterminator, { aim: 1, puff: 1 }, 58, 142, 2.2, 15) + stand(nurse, { dose: 1 }, 204, 142, 2.2, 7) + stand(quarterback, { breathe: 0.5 }, 24, 128, 1.9, 1) + stand(quarterback, {}, 238, 126, 1.8, 6);
  return out;
}

// 2 and 3. The robots take away everything invented since 1930, and the cities are abandoned
const tv = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${line('-3,-13 -1,-8 4,-14', '#c8ccd0', 0.8)}${rect(-9, -8, 18, 14, '#7c4e34')}${rect(-7.5, -6.5, 11.5, 11, '#1a1e28')}${rect(-6.5, -5.5, 9.5, 9, '#6ab0d8')}${poly('-6.5,-5.5 -1,-5.5 -5,3.5 -6.5,3.5', '#b0e0f4')}${circle(6.3, -4, 1.2, '#f0d890')}${circle(6.3, 0, 1.2, '#f0d890')}</g>`;
const computer = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${rect(-9, 3, 18, 5, '#c8c4b0')}${rect(-7, 5, 8, 1, '#5c5a50')}${rect(-7.5, -11, 15, 13, '#dcd8c4')}${rect(-6, -9.5, 12, 9.5, '#143424')}${rect(-5, -8, 6, 1, '#6af090')}${rect(-5, -6, 8, 1, '#6af090')}${rect(-5, -4, 4, 1, '#6af090')}</g>`;
const fridge = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${rect(-6, -11, 12, 22, '#e8ece8')}${rect(-6, -4, 12, 1, '#98a4a4')}${rect(3, -9, 1.2, 4, '#78868a')}${rect(3, -2, 1.2, 7, '#78868a')}${rect(-6, 9.5, 12, 1.5, '#78868a')}</g>`;
const phone = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${rect(-4.5, -8, 9, 16, '#14161c')}${rect(-3.5, -6.5, 7, 12, '#5aa8e8')}${[0, 1, 2, 3, 4, 5].map(i => rect(-2.7 + (i % 2) * 3, -5.5 + Math.floor(i / 2) * 3.4, 2.2, 2.2, ['#ffcf5a', '#f06a60', '#7ae08a', '#ffffff', '#c88aff', '#ff9a4a'][i])).join('')}</g>`;
function city() {
  let out = bands(0, 100, ['#5c4a68', '#7c5668', '#a06a64', '#c88860', '#e4aa6c', '#f0c888']) + circle(150, 78, 15, '#fbe6b0');
  const rnd = luck(9); for (let i = 0; i < 26; i++) { const x = i * 10.4 - 4, h = 14 + rnd() * 34; out += rect(x, 98 - h, 11, h, i % 2 ? '#80607a' : '#8c6a7c'); if (rnd() < 0.5) out += poly(`${x},${98 - h} ${x + 4},${92 - h} ${x + 11},${98 - h}`, i % 2 ? '#80607a' : '#8c6a7c'); }      // not one light on
  out += bands(96, H, ['#4e5a40', '#4a4c46', '#54544e', '#5c5c56']);
  out += poly('0,152 0,132 110,97 150,97 256,140 256,152', '#5a5854') + [[128, 100, 3], [130, 108, 5], [133, 120, 8], [137, 138, 12]].map(([x, y, h]) => poly(`${x - h * 0.12},${y} ${x + h * 0.12},${y} ${x + h * 0.25},${y + h} ${x - h * 0.2},${y + h}`, '#c8bc98')).join('');
  out += prop('office', 38, 118, 0.92) + prop('flats', 214, 122, 0.86) + prop('tree1', 92, 106, 0.6) + prop('tree2', 176, 104, 0.6) + prop('carb-1', 186, 134, 0.9) + prop('bush1', 164, 118, 0.8) + prop('fern1', 100, 122, 0.9) + prop('vines2', 90, 140, 0.9);
  const fly = (x, y, k, way, load, below) => { const wire = c => line(`${x - 5 * k},${y - 22 * k} ${x},${y - 22 * k + below * 0.5} ${x + 5 * k},${y - 22 * k}`, c, 0.8); return wire('#20242c') + stand(drone, { spin: 0.5, load: 0 }, x, y, k, way, { shade: 0 }) + load; };
  out += fly(112, 60, 1.5, 1, tv(112, 48, 1.25), 14) + fly(160, 42, 1.15, 2, phone(160, 33, 0.95), 12) + fly(212, 34, 0.8, 1, computer(212, 27, 0.75), 9) + fly(242, 20, 0.5, 1, tv(242, 16, 0.4), 4) + fly(228, 12, 0.36, 1, '', 0);
  out += stand(mule, { step: 0.8 }, 118, 146, 2, 1) + fridge(100, 84, 1.15) + computer(119, 86, 1.2) + tv(136, 89, 0.9) + line('93,98 97,70 120,71 142,82 143,97', '#d8c8a0', 1);
  out += stand(mule, { step: 2.4 }, 36, 144, 1.5, 1) + tv(28, 102, 1) + computer(46, 102, 0.95);
  return out;
}

// 4. The robots resurrect the dinosaurs
function laboratory() {
  let out = bands(0, 100, ['#101820', '#14202a', '#182834', '#1c303c']); const rnd = luck(12);
  for (let i = 0; i < 9; i++) out += rect(i * 32 - 6, 0, 2, 98, '#0c1218'); out += rect(0, 20, W, 5, '#2c3a44') + rect(0, 25, W, 1.5, '#0c1218') + rect(0, 8, W, 3, '#243039');
  for (let i = 0; i < 3; i++) { const x = [16, 200, 228][i]; out += rect(x, 34, 22, 28, '#2c3a44') + rect(x + 2, 36, 18, 14, '#0a2018'); for (let k = 0; k < 9; k++) { const a = k * 0.8 + i; out += rect(x + 3 + k * 1.8, 42 + Math.sin(a) * 4, 1.4, 1.4, '#6af090') + rect(x + 3 + k * 1.8, 42 - Math.sin(a) * 4, 1.4, 1.4, '#ff8a4a'); } for (let k = 0; k < 4; k++) out += circle(x + 4 + k * 4.6, 56, 1.3, ['#ff5040', '#ffcf5a', '#48e060', '#5aa0ff'][(k + i) % 4]); }      // the recipe
  out += bands(96, H, ['#243038', '#2a3842', '#32424c', '#3a4c56']) + rect(0, 95, W, 2, '#0c1218');
  out += '<ellipse cx="128" cy="134" rx="82" ry="17" fill="#6af090" opacity=".13"/><ellipse cx="128" cy="132" rx="56" ry="11" fill="#6af090" opacity=".2"/>';
  // the tank
  const tank = (x, y, w, h, inside) => { const e = w * 0.16; return `<ellipse cx="${x}" cy="${y + 5}" rx="${w / 2 + 6}" ry="${e + 3}" fill="#0c1218"/>` + rect(x - w / 2 - 5, y - 4, w + 10, 9, '#5a6874') + `<ellipse cx="${x}" cy="${y + 5}" rx="${w / 2 + 5}" ry="${e + 1}" fill="#5a6874"/>` + `<ellipse cx="${x}" cy="${y - 4}" rx="${w / 2 + 5}" ry="${e + 1}" fill="#8a98a4"/>` +
    rect(x - w / 2, y - h, w, h - 4, '#1c7c4c') + `<ellipse cx="${x}" cy="${y - 4}" rx="${w / 2}" ry="${e}" fill="#1c7c4c"/>` + rect(x - w * 0.36, y - h, w * 0.72, h - 4, '#2ca064') + rect(x - w * 0.2, y - h, w * 0.4, h - 3, '#44c47c') + inside +
    [...Array(9)].map(() => circle(x + (rnd() - 0.5) * w * 0.8, y - 8 - rnd() * (h - 16), 0.7 + rnd() * 1.4, '#c8ffd8', 'opacity=".8"')).join('') + rect(x - w * 0.43, y - h, w * 0.07, h - 5, '#d8ffe8', 'opacity=".55"') + rect(x + w * 0.4, y - h, w * 0.04, h - 5, '#d8ffe8', 'opacity=".35"') +
    `<ellipse cx="${x}" cy="${y - h}" rx="${w / 2 + 5}" ry="${e + 1}" fill="#5a6874"/>` + rect(x - w / 2 - 5, y - h - 9, w + 10, 9, '#5a6874') + `<ellipse cx="${x}" cy="${y - h - 9}" rx="${w / 2 + 5}" ry="${e + 1}" fill="#8a98a4"/>` + `<ellipse cx="${x}" cy="${y - h - 9}" rx="${w / 2 - 6}" ry="${e - 3}" fill="#5a6874"/>`; };
  out += line('128,14 128,0', '#5a6874', 9) + line('108,18 92,8 92,0', '#8a4038', 3.5) + line('148,18 166,8 166,0', '#3c6a90', 3.5);
  out += tank(128, 126, 78, 98, stand(dilophosaurus, { sway: 0.8, look: 0.6 }, 124, 112, 2.3, 2, { shade: 0 }));
  // the ones that are ready
  const egg = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="2" cy="0" rx="9" ry="3" fill="#000" opacity=".35"/><ellipse cx="0" cy="-9" rx="7.4" ry="9.8" fill="#d8ccA8"/><ellipse cx="-1.6" cy="-11" rx="4.8" ry="6.6" fill="#f0e8cc"/>${circle(3, -6, 1.3, '#a8885c')}${circle(-3, -5, 1, '#a8885c')}${circle(1, -14, 1, '#a8885c')}${circle(4.4, -11, 0.8, '#a8885c')}</g>`;
  const cracked = (x, y, k, inside) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="2" cy="0" rx="9" ry="3" fill="#000" opacity=".35"/><ellipse cx="0" cy="-8.4" rx="7.2" ry="2.4" fill="#8a7448"/></g>${inside}<g transform="translate(${x} ${y}) scale(${k})">${poly('-7.4,-9 -5,-7 -3,-10 -0.6,-6.6 1.6,-9.6 4,-6.8 7.4,-9.4 6.6,-4 3.4,-0.4 0,0.6 -3.4,-0.4 -6.6,-4', '#d8ccA8')}${poly('-6.6,-7.6 -5,-6 -3,-9 -1.6,-6.4 -2,-1 -5,-3', '#f0e8cc')}${circle(3, -4, 1.1, '#a8885c')}</g>`;
  out += stand(mule, { charge: 0.4 }, 44, 138, 2, 0) + stand(drone, { spin: 0.5, load: 0, light: true }, 208, 104, 1.7, 7, { shade: 0 }) + line('203,76 199,86 202,94', '#8a98a4', 1.6) + line('213,76 217,86 214,94', '#8a98a4', 1.6);
  out += egg(208, 112, 1.25) + egg(238, 128, 1.4) + egg(176, 146, 1.4) + cracked(208, 148, 2, stand(tiny, { rear: 0.6 }, 208, 142, 2.5, 5, { shade: 0 })) + egg(92, 149, 1.25);
  return out;
}

// 5. The dinosaurs escape
function loose() {
  let out = bands(0, 100, ['#101820', '#14202a', '#182834', '#1c303c']); const rnd = luck(21);
  for (let i = 0; i < 9; i++) out += rect(i * 32 - 6, 0, 2, 98, '#0c1218'); out += rect(0, 8, W, 3, '#243039') + rect(0, 20, W, 5, '#2c3a44') + rect(0, 25, W, 1.5, '#0c1218');
  out += bands(96, H, ['#243038', '#2a3842', '#32424c', '#3a4c56']) + rect(0, 95, W, 2, '#0c1218');
  // the hole in the wall, and the city outside
  const hole = '84,100 78,84 86,70 74,54 88,40 84,24 104,16 118,4 138,10 160,2 176,14 196,18 200,36 214,50 204,66 212,84 204,100';
  out += `<clipPath id="hole"><polygon points="${hole}"/></clipPath><polygon points="${hole}" fill="#0c1218" stroke="#5a6874" stroke-width="5" stroke-linejoin="round"/><g clip-path="url(#hole)">` + bands(0, 88, ['#5c4a68', '#7c5668', '#a06a64', '#c88860', '#e4aa6c', '#f0c888']) + circle(108, 66, 12, '#fbe6b0');
  for (let i = 0; i < 14; i++) { const x = 74 + i * 10.4, h = 12 + rnd() * 26; out += rect(x, 88 - h, 11, h, i % 2 ? '#80607a' : '#8c6a7c'); }
  out += rect(0, 86, W, 20, '#4e5a40') + prop('tree2', 196, 92, 0.7) + prop('bush1', 96, 95, 0.9) + stand(brachiosaurus, { step: 1 }, 146, 97, 1.25, 1) + '</g>';
  for (const [x, y, w, h] of [[78, 100, 14, 6], [92, 104, 9, 5], [198, 101, 16, 7], [186, 106, 8, 4], [214, 108, 10, 5]]) out += poly(`${x},${y} ${x + w * 0.4},${y - h} ${x + w},${y - h * 0.3} ${x + w * 0.8},${y + h * 0.5} ${x + w * 0.2},${y + h * 0.5}`, '#5a6874') + poly(`${x + 1},${y - 0.6} ${x + w * 0.4},${y - h} ${x + w * 0.9},${y - h * 0.3}`, '#8a98a4');
  // what's left of the tank
  out += '<ellipse cx="58" cy="136" rx="58" ry="11" fill="#2ca064" opacity=".75"/><ellipse cx="66" cy="137" rx="40" ry="6.5" fill="#6af090" opacity=".55"/>';
  out += '<ellipse cx="44" cy="131" rx="45" ry="15" fill="#0c1218"/><ellipse cx="44" cy="127" rx="44" ry="14" fill="#5a6874"/><ellipse cx="44" cy="122" rx="44" ry="14" fill="#8a98a4"/><ellipse cx="44" cy="122" rx="38" ry="11" fill="#1c7c4c"/>';
  out += poly('6,122 8,70 15,92 20,60 27,100 33,111 20,116', '#44c47c', 'opacity=".55"') + poly('82,122 81,84 75,102 70,92 66,113 58,114 72,116', '#44c47c', 'opacity=".55"') + poly('8,70 10,72 12,112 8,118', '#d8ffe8', 'opacity=".7"') + poly('20,60 21.6,66 23,92 20,82', '#d8ffe8', 'opacity=".7"') + poly('81,84 79.6,90 80,116 82,116', '#d8ffe8', 'opacity=".7"');
  for (let i = 0; i < 14; i++) { const x = 70 + rnd() * 60, y = 128 + rnd() * 18, k = 1.5 + rnd() * 3; out += poly(`${x},${y} ${x + k},${y - k * 0.8} ${x + k * 1.5},${y + k * 0.5}`, i % 2 ? '#a8f0c8' : '#d8ffe8'); }
  // one robot, not enjoying it
  out += stand(mule, { crouch: 4 }, 212, 140, 1.9, 5) + spark(186, 114, 8) + stand(tiny, { rear: 0.5 }, 215, 98, 2.1, 6, { shade: 0 }) + stand(tiny, { step: 1.2 }, 242, 148, 1.9, 9) + stand(tiny, { step: 3 }, 172, 149, 1.9, 1);
  out += stand(dilophosaurus, { fan: 1, rear: 1 }, 48, 126, 2.1, 1) + stand(velociraptor, { step: 1.4 }, 124, 142, 1.9, 1);
  return out;
}

// 6. The dinosaurs help the wild take back the cities
const sapling = (x, y, k, lean = 0) => `<g transform="translate(${x} ${y}) rotate(${lean}) scale(${k})">` + poly('-2.6,0 2.6,0 1.8,4 -1.8,4', '#5a4030') + line('0,1 0,-9', '#6a5030', 1.1) + [[-3, -7, -30], [3, -8.4, 30], [-2.4, -11, -50], [2.2, -12, 50], [0, -13.6, 90]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="3.4" ry="1.9" transform="rotate(${a} ${x} ${y})" fill="${y < -10 ? '#a4dc5c' : '#6cb444'}"/>`).join('') + '</g>';
function wild() {
  let out = bands(0, 100, ['#4a9cc0', '#64b0c8', '#84c4cc', '#a8d8cc', '#cce8c8', '#ecf4cc']) + circle(120, 58, 15, '#fffbe0'); const rnd = luck(9);
  for (let i = 0; i < 26; i++) { const x = i * 10.4 - 4, h = 14 + rnd() * 34, c = i % 2 ? '#7cae98' : '#8abaa0'; out += rect(x, 98 - h, 11, h, c) + circle(x + 3, 98 - h, 4, '#68a47c') + circle(x + 8, 99 - h, 3.4, '#74ae84'); }      // the same city, with trees on every roof
  out += bands(92, H, ['#5c8a48', '#568444', '#4e7a40', '#487238']);
  out += poly('0,152 0,138 112,97 146,97 256,146 256,152', '#5e6258') + [[128, 100, 3], [131, 108, 5]].map(([x, y, h]) => poly(`${x - h * 0.12},${y} ${x + h * 0.12},${y} ${x + h * 0.25},${y + h} ${x - h * 0.2},${y + h}`, '#c8bc98')).join('');
  for (const [x, y, w] of [[60, 128, 22], [150, 106, 14], [206, 138, 26], [112, 144, 30], [88, 113, 14], [166, 124, 18]]) out += `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.26}" fill="#4e7a40"/><ellipse cx="${x - 2}" cy="${y - 1}" rx="${w * 0.7}" ry="${w * 0.17}" fill="#649648"/>`;      // grass, coming up through the road
  out += prop('office', 30, 112, 0.92) + prop('flats', 230, 114, 0.86) + prop('tree1', 82, 108, 0.75) + prop('tree2', 186, 106, 0.8) + prop('tree1', 160, 100, 0.5) + prop('bush1', 64, 116, 0.9) + prop('bush1', 206, 118, 0.9);
  out += stand(brachiosaurus, { step: 1, look: 0.4 }, 122, 124, 2.1, 1);
  // where it's walked, things grow
  for (const [x, y, k] of [[20, 128, 1.1], [44, 138, 1.3], [66, 126, 0.9]]) out += `<ellipse cx="${x}" cy="${y + 2}" rx="${9 * k}" ry="${3 * k}" fill="#3c4a34"/>` + sapling(x - 3 * k, y, 0.75 * k, -8) + sapling(x + 4 * k, y + 1, 0.55 * k, 12) + circle(x + 7 * k, y - 1, 1.6 * k, '#ffcf5a') + circle(x - 7 * k, y + 1, 1.4 * k, '#f08ab0');
  // and the little ones bring more
  out += stand(tiny, { step: 1.2 }, 176, 146, 2.2, 1) + sapling(194, 130, 1, 14) + stand(tiny, { step: 3 }, 214, 134, 1.9, 1) + sapling(230, 120, 0.85, 14) + stand(tiny, { step: 2 }, 84, 149, 2, 1) + sapling(100, 135, 0.9, 14);
  out += prop('fern1', 246, 150, 1.1) + prop('fern1', 6, 150, 1.1) + prop('vines2', 134, 146, 0.8);
  return out;
}

module.exports = [['card-created', workshop], ['card-outlawed', city], ['card-dinosaurs', laboratory], ['card-loose', loose], ['card-wild', wild]].map(([id, make]) => ({ id, sheet: 'cards', w: W, h: H, ox: 0, oy: 0, make: () => ({ art: `<svg x="0" y="0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${make()}</svg>` }) }));
