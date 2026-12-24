// node test.js
const assert = require('assert');
const { slide, stuck, around, layPeels, reveal } = require('./logic.js');

const board = rows => rows.flat().map((v, i) => v ? { id: i + 1, v } : null);
const values = cells => cells.map(t => t?.v ?? 0);
const E = [0, 0, 0, 0];

assert.deepEqual(values(slide(board([[2, 2, 2, 2], E, E, E]), 0).cells).slice(0, 4), [4, 4, 0, 0]);
assert.deepEqual(values(slide(board([[2, 2, 2, 0], E, E, E]), 1).cells).slice(0, 4), [0, 0, 2, 4]); // vanaf de rand
assert.deepEqual(values(slide(board([[4, 2, 2, 0], E, E, E]), 0).cells).slice(0, 4), [4, 4, 0, 0]);  // niet doorsmelten
assert.equal(slide(board([[2, 0, 0, 0], [2, 0, 0, 0], E, E]), 3).cells[12].v, 4);
assert.equal(slide(board([[2, 4, 0, 0], E, E, E]), 0).moved, false);
assert.equal(slide(board([[2, 2, 0, 0], E, E, E]), 0).gain, 4);
assert.equal(stuck(board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]])), true);
assert.equal(stuck(board([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]])), false);

// Willekeurig spelen: de som blijft gelijk en elke steen heeft een eigen id.
for (let n = 0; n < 300; n++) {
  const cells = board([...Array(4)].map(() => [...Array(4)].map(() => [0, 2, 4, 8][Math.random() * 4 | 0])));
  const r = slide(cells, n % 4), sum = c => values(c).reduce((a, b) => a + b, 0);
  assert.equal(sum(r.cells), sum(cells));
  const ids = r.cells.filter(Boolean).map(t => t.id);
  assert.equal(new Set(ids).size, ids.length);
}

assert.equal(around(0, 9, 12).length, 3);
assert.equal(around(10, 9, 12).length, 8);
for (let first = 0; first < 108; first++) {
  const peels = layPeels(9, 12, 16, first);
  assert.equal(peels.size, 16);
  assert.ok(![first, ...around(first, 9, 12)].some(i => peels.has(i)));
  const opened = reveal(first, peels, new Set(), new Set(), 9, 12);
  assert.ok(opened.length >= 4 && !opened.some(i => peels.has(i)));
  assert.equal(new Set(opened).size, opened.length);
}
console.log('ok');
