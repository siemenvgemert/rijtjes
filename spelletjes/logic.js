// Spelregels zonder scherm, zodat test.js ze kan controleren.

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Schuif een bord van 16 vakken ({ id, v } of null). dir: 0 links, 1 rechts, 2 omhoog, 3 omlaag.
// gone: de stenen die in een andere opgaan, met het vak waar ze heen schuiven.
function slide(cells, dir) {
  const next = Array(16).fill(null), gone = [], merged = [];
  let gain = 0;
  for (let line = 0; line < 4; line++) {
    const at = k => { const p = dir % 2 ? 3 - k : k; return dir < 2 ? line * 4 + p : p * 4 + line; };
    let to = 0, last = null;
    for (let k = 0; k < 4; k++) {
      const tile = cells[at(k)];
      if (!tile) continue;
      if (last && last.v === tile.v) {
        const sum = { id: tile.id, v: tile.v * 2 };
        next[at(to - 1)] = sum;
        gone.push({ ...last, at: at(to - 1) });
        merged.push(sum.id);
        gain += sum.v;
        last = null;
      } else {
        next[at(to++)] = tile;
        last = tile;
      }
    }
  }
  const moved = next.some((t, i) => t?.id !== cells[i]?.id || t?.v !== cells[i]?.v);
  return { cells: next, gone, merged, gain, moved };
}

const stuck = cells => [0, 1, 2, 3].every(d => !slide(cells, d).moved);

function around(i, w, h) {
  const x = i % w, y = Math.floor(i / w), list = [];
  for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++)
    for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++)
      if (a !== x || b !== y) list.push(b * w + a);
  return list;
}

// Leg `count` schillen neer, nooit op of naast het eerst aangetikte vak.
function layPeels(w, h, count, first) {
  const free = new Set([first, ...around(first, w, h)]);
  return new Set(shuffle([...Array(w * h).keys()].filter(i => !free.has(i))).slice(0, count));
}

// Alle vakken die opengaan als je `from` aantikt.
function reveal(from, peels, open, flags, w, h) {
  const list = [], todo = [from], seen = new Set(todo);
  while (todo.length) {
    const i = todo.pop();
    if (open.has(i) || flags.has(i)) continue;
    list.push(i);
    const near = around(i, w, h);
    if (peels.has(i) || near.some(n => peels.has(n))) continue;
    for (const n of near) if (!seen.has(n)) { seen.add(n); todo.push(n); }
  }
  return list;
}

if (typeof module !== 'undefined') module.exports = { shuffle, slide, stuck, around, layPeels, reveal };
