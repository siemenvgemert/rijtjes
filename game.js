// Spelregels en computerspeler. Stenen zijn ids 0..105; 104 en 105 zijn jokers.
const isJoker = id => id >= 104;
const num = id => id % 13 + 1;
const color = id => Math.floor(id % 52 / 13);

// Punten van een geldige set, 0 als de set ongeldig is.
function setValue(ids) {
  const len = ids.length, real = ids.filter(i => !isJoker(i));
  if (len < 3 || !real.length) return 0;
  const nums = real.map(num), cols = real.map(color);
  if (len <= 4 && new Set(nums).size === 1 && new Set(cols).size === cols.length)
    return nums[0] * len;
  const min = Math.min(...nums), max = Math.max(...nums);
  if (len <= 13 && new Set(cols).size === 1 && new Set(nums).size === nums.length && max - min < len) {
    const start = Math.min(min, 14 - len); // jokers zo hoog mogelijk
    return len * (2 * start + len - 1) / 2;
  }
  return 0;
}

// Volgorde om te tonen: groep op kleur, rij op nummer met jokers in de gaten.
function arrange(ids) {
  const real = ids.filter(i => !isJoker(i)).sort((a, b) => num(a) - num(b) || color(a) - color(b));
  const jokers = ids.filter(isJoker);
  if (!setValue(ids) || new Set(real.map(num)).size === 1) return [...real, ...jokers];
  const start = Math.min(num(real[0]), 14 - ids.length);
  return ids.map((_, k) => real.find(i => num(i) === start + k) ?? jokers.pop());
}

// '' als de beurt mag, anders de reden.
function checkTurn(before, after, played, opened) {
  if (!played.length) return 'Leg eerst een steen, of pak er een.';
  if (after.some(s => !setValue(s))) return 'Niet alle rijen op tafel kloppen.';
  if (!opened) {
    const key = s => [...s].sort((a, b) => a - b).join();
    const old = new Set(before.map(key));
    let points = 0;
    for (const s of after) {
      if (old.has(key(s))) continue;
      if (!s.every(i => played.includes(i)))
        return 'Je eerste beurt mag alleen met eigen stenen, zonder de tafel te veranderen.';
      points += setValue(s);
    }
    if (points < 30) return `Je eerste beurt moet minstens 30 punten zijn (nu ${points}).`;
  }
  return '';
}

// Beste combinatie van sets uit een rek (zoeken met geheugen).
function bestSets(rack, score) {
  const have = Array.from({ length: 52 }, () => []);
  const jokers = rack.filter(isJoker);
  for (const id of rack) if (!isJoker(id)) have[color(id) * 13 + num(id) - 1].push(id);
  const count = have.map(a => a.length);
  const memo = new Map();

  // Sets waarvan k de laagste echte steen is. -1 = joker.
  function candidates(k, j) {
    const c = Math.floor(k / 13), n = k % 13 + 1, out = [];
    for (let s = Math.max(1, n - j); s <= n; s++) {
      const set = [];
      let used = 0;
      for (let m = s; m <= 13; m++) {
        const x = c * 13 + m - 1;
        if (m >= n && count[x]) set.push(x);
        else if (used < j) { set.push(-1); used++; }
        else break;
        if (m >= n && set.length >= 3) out.push([...set]);
      }
    }
    const others = [];
    for (let d = c + 1; d < 4; d++) if (count[d * 13 + n - 1]) others.push(d * 13 + n - 1);
    for (let mask = 0; mask < 1 << others.length; mask++) {
      const set = [k, ...others.filter((_, b) => mask >> b & 1)];
      for (let extra = 0; extra <= j && set.length + extra <= 4; extra++)
        if (set.length + extra >= 3) out.push([...set, ...Array(extra).fill(-1)]);
    }
    return out;
  }

  const fake = x => x < 0 ? 104 : x; // x = kleur*13+nummer-1 is ook een geldig steen-id
  function solve(from, j) {
    while (from < 52 && !count[from]) from++;
    if (from === 52) return { score: 0, sets: [] };
    const key = count.join('') + j;
    if (memo.has(key)) return memo.get(key);
    count[from]--; // deze steen niet gebruiken
    let best = solve(from, j);
    count[from]++;
    for (const set of candidates(from, j)) {
      let used = 0;
      for (const x of set) x < 0 ? used++ : count[x]--;
      const rest = solve(from, j - used);
      const total = rest.score + score(set.map(fake));
      for (const x of set) if (x >= 0) count[x]++;
      if (total > best.score) best = { score: total, sets: [set, ...rest.sets] };
    }
    memo.set(key, best);
    return best;
  }

  const { sets } = solve(0, jokers.length);
  const pool = have.map(a => [...a]), js = [...jokers];
  return sets.map(s => s.map(x => x < 0 ? js.pop() : pool[x].pop()));
}

// Zet van de computer: { table, rack }, of null als hij niets kan.
// ponytail: verbouwt bestaande rijen niet, legt alleen nieuwe sets en legt aan.
function aiMove(rack, table, opened) {
  table = table.map(s => [...s]);
  let left = [...rack];
  const sets = bestSets(left, s => opened ? s.length * 100 + setValue(s) : setValue(s));
  if (!opened && sets.reduce((t, s) => t + setValue(s), 0) < 30) return null;
  for (const s of sets) {
    table.push(arrange(s));
    left = left.filter(i => !s.includes(i));
  }
  if (opened) {
    for (let again = true; again;) {
      again = false;
      // jokers als laatste aanleggen
      for (const id of [...left].sort((a, b) => a - b)) {
        const i = table.findIndex(s => setValue([...s, id]));
        if (i < 0) continue;
        table[i] = arrange([...table[i], id]);
        left = left.filter(x => x !== id);
        again = true;
      }
    }
  }
  return left.length < rack.length ? { table, rack: left } : null;
}

if (typeof module !== 'undefined')
  module.exports = { isJoker, num, color, setValue, arrange, checkTurn, bestSets, aiMove };
