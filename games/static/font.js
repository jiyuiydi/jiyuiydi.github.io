'use strict';
// A tiny pixel font: capitals 5 pixels tall, 1 to 5 wide.
const Font = (() => {
  const shapes = {
    A: '.#./#.#/###/#.#/#.#', B: '##./#.#/##./#.#/##.', C: '.##/#../#../#../.##', D: '##./#.#/#.#/#.#/##.',
    E: '###/#../##./#../###', F: '###/#../##./#../#..', G: '.###/#.../#.##/#..#/.###', H: '#.#/#.#/###/#.#/#.#',
    I: '#/#/#/#/#', J: '..#/..#/..#/#.#/.#.', K: '#..#/#.#./##../#.#./#..#', L: '#../#../#../#../###',
    M: '#...#/##.##/#.#.#/#...#/#...#', N: '#..#/##.#/#.##/#..#/#..#', O: '.##./#..#/#..#/#..#/.##.', P: '##./#.#/##./#../#..',
    Q: '.##./#..#/#..#/#.#./.#.#', R: '##./#.#/##./#.#/#.#', S: '.##/#../.#./..#/##.', T: '###/.#./.#./.#./.#.',
    U: '#.#/#.#/#.#/#.#/###', V: '#.#/#.#/#.#/#.#/.#.', W: '#...#/#...#/#.#.#/##.##/#...#', X: '#.#/#.#/.#./#.#/#.#',
    Y: '#.#/#.#/.#./.#./.#.', Z: '###/..#/.#./#../###',
    0: '###/#.#/#.#/#.#/###', 1: '.#/##/.#/.#/.#', 2: '##./..#/.#./#../###', 3: '##./..#/.#./..#/##.', 4: '#.#/#.#/###/..#/..#',
    5: '###/#../##./..#/##.', 6: '.##/#../###/#.#/###', 7: '###/..#/.#./.#./.#.', 8: '###/#.#/###/#.#/###', 9: '###/#.#/###/..#/##.',
    '@': '.###./#...#/#.###/#..../.###.', '+': '.../.#./###/.#./...', '*': '#.#.#/.###./#####/.###./#.#.#',
    '.': '././././#', ',': '../../../.#/#.', '!': '#/#/#/./#', '?': '##./..#/.#./.../.#.', "'": '#/#/././.',
    '-': '.../.../###/.../...', '/': '..#/..#/.#./#../#..', '"': '#.#/#.#/.../.../...', '&': '.#../#.#./.#../#.##/.##.', '(': '.#/#./#./#./.#', ')': '#./.#/.#/.#/#.', ':': './#/./#/.', ' ': '../../../../..',
    '▯': '####/#..#/#..#/#..#/#..#/#..#/####',                     // what a font shows for a symbol it doesn't have
  };
  const glyphs = {};
  for (const [ch, s] of Object.entries(shapes)) glyphs[ch] = s.split('/');
  const get = ch => glyphs[ch] || glyphs['?'];

  function width(text, size = 1) {
    let w = 0;
    for (const ch of text.toUpperCase()) w += get(ch)[0].length + 1;
    return Math.max(0, w - 1) * size;
  }
  // align: 0 starts at x, 0.5 centers on it, 1 ends at it
  function draw(g, text, x, y, color, size = 1, align = 0) {
    x = Math.round(x - width(text, size) * align); y = Math.round(y);
    g.fillStyle = color;
    for (const ch of text.toUpperCase()) {
      const rows = get(ch);
      rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') g.fillRect(x + i * size, y + j * size, size, size); });
      x += (rows[0].length + 1) * size;
    }
  }
  function wrap(text, max) {
    const lines = [''];
    for (const word of text.split(' ')) {
      const last = lines[lines.length - 1], next = last ? last + ' ' + word : word;
      if (last && width(next) > max) lines.push(word); else lines[lines.length - 1] = next;
    }
    return lines;
  }
  const fit = (text, max, most = 2) => (width(text, most) <= max ? most : 1);      // the biggest size it fits in, up to most
  return { draw, width, wrap, fit };
})();
