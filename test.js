// node test.js
const assert = require('assert');
const { setValue, arrange, checkTurn, aiMove } = require('./game.js');
const t = (c, n, copy = 0) => copy * 52 + c * 13 + n - 1;
const J = 104, J2 = 105;

assert.equal(setValue([t(0, 3), t(0, 4), t(0, 5)]), 12);
assert.equal(setValue([t(0, 7), t(1, 7), t(2, 7)]), 21);
assert.equal(setValue([t(0, 12), t(0, 13), J]), 36);            // joker is 11
assert.equal(setValue([t(0, 3), J, t(0, 5)]), 12);
assert.equal(setValue([t(0, 7), t(0, 7, 1), t(1, 7)]), 0);      // dubbele kleur
assert.equal(setValue([t(0, 12), t(0, 13), t(0, 1)]), 0);       // niet rondlopen
assert.equal(setValue([t(0, 3), t(0, 4)]), 0);
assert.deepEqual(arrange([t(0, 5), J, t(0, 3)]), [t(0, 3), J, t(0, 5)]);

const run = [t(0, 9), t(0, 10), t(0, 11)];
assert.equal(checkTurn([], [run], run, false), '');
assert.match(checkTurn([], [[t(0, 3), t(0, 4), t(0, 5)]], [t(0, 3), t(0, 4), t(0, 5)], false), /30/);
assert.match(checkTurn([run], [[...run, t(0, 12)]], [t(0, 12)], false), /eigen stenen/);
assert.equal(checkTurn([run], [[...run, t(0, 12)]], [t(0, 12)], true), '');
assert.match(checkTurn([], [], [], true), /pak/);

assert.equal(aiMove([t(0, 1), t(1, 5), t(2, 9)], [], false), null);
assert.equal(aiMove([...run, t(3, 2)], [], false).rack.length, 1);
assert.equal(aiMove([t(0, 12), t(3, 2)], [run], true).rack.length, 1);
assert.equal(aiMove([t(0, 13), t(1, 13), J, J2], [], false).rack.length, 0);

// Willekeurige partijen: elke computerzet moet legaal zijn en geen steen kwijtraken.
let seed = 1;
const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
let slowest = 0, finished = 0;
for (let game = 0; game < 100; game++) {
  const pool = [...Array(106).keys()].sort(() => rnd() - 0.5);
  const players = [0, 1].map(() => ({ rack: pool.splice(0, 14), opened: false }));
  let table = [], passes = 0;
  for (let turn = 0; passes < 2 && players.every(p => p.rack.length); turn++) {
    const p = players[turn % 2], start = Date.now();
    const move = aiMove(p.rack, table, p.opened);
    slowest = Math.max(slowest, Date.now() - start);
    if (move) {
      const played = p.rack.filter(i => !move.rack.includes(i));
      assert.equal(checkTurn(table, move.table, played, p.opened), '');
      table = move.table; p.rack = move.rack; p.opened = true; passes = 0;
    } else if (pool.length) { p.rack.push(pool.pop()); passes = 0; }
    else passes++;
    const all = [...pool, ...table.flat(), ...players.flatMap(q => q.rack)];
    assert.equal(all.length, 106);
    assert.equal(new Set(all).size, 106);
  }
  if (players.some(p => !p.rack.length)) finished++;
}
console.log(`OK: 100 partijen, ${finished} uitgespeeld, traagste computerzet ${slowest} ms`);
