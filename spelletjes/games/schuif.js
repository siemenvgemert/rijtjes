game({
  id: 'schuif', name: 'schuif', unit: 'punten',
  hint: 'Veeg de stenen. Gelijke getallen smelten samen. Haal jij 2048?',
  bg: '#85bf43', fg: '#03193d',
  art: `<g font-family="Helvetica Neue, Arial, sans-serif" font-weight="900" font-size="25" letter-spacing="-1.5" text-anchor="middle">
    <rect x="22" y="16" width="44" height="44" rx="6" fill="#fff3dc"/><text x="44" y="47" fill="#03193d">2</text>
    <rect x="71" y="16" width="44" height="44" rx="6" fill="#ffc20a"/><text x="93" y="47" fill="#03193d">8</text>
    <rect x="71" y="65" width="44" height="44" rx="6" fill="#052f9b"/><text x="93" y="96" fill="#fff3dc">64</text>
    <rect x="120" y="65" width="44" height="44" rx="6" fill="#fa401c"/><text x="142" y="96" fill="#03193d">32</text></g>`,
  start(stage, ui) {
    const COLORS = { 2: ['#fff3dc', '#03193d'], 4: ['#ffe2a3', '#03193d'], 8: ['#ffc20a', '#03193d'], 16: ['#ff9a1f', '#03193d'], 32: ['#fa6a3c', '#03193d'],
      64: ['#4d7df0', '#03193d'], 128: ['#1f55d6', '#fff3dc'], 256: ['#052f9b', '#fff3dc'], 512: ['#a9dd6c', '#03193d'], 1024: ['#85bf43', '#03193d'], 2048: ['#ffffff', '#fa401c'] };
    let S = ui.load(), before = null;
    const nodes = new Map();
    const grid = el('div', { className: 'grid' });
    const place = i => [1.6 + (i % 4) * 24.9, 1.6 + Math.floor(i / 4) * 24.9]; // procenten van het bord
    for (let i = 0; i < 16; i++) {
      const spot = el('i'), [x, y] = place(i);
      spot.style.left = x + '%'; spot.style.top = y + '%';
      grid.append(spot);
    }
    const undo = el('button', { className: 'btn', textContent: 'herstel' });
    stage.append(grid, undo);

    const add = () => {
      const free = S.cells.flatMap((t, i) => t ? [] : [i]);
      S.cells[free[Math.floor(Math.random() * free.length)]] = { id: S.next++, v: Math.random() < .9 ? 2 : 4 };
    };

    function put(tile, i) {
      let node = nodes.get(tile.id);
      if (!node) {
        node = el('div', { className: 'num' });
        node.append(el('b'));
        grid.append(node);
        nodes.set(tile.id, node);
        anim(node.firstChild, [{ transform: 'scale(0)' }, { transform: 'scale(0)', offset: .4 }, { transform: 'none' }], 240);
      }
      const [x, y] = place(i), face = node.firstChild;
      node.style.translate = `${x / .222}% ${y / .222}%`; // translate rekent in procenten van de steen
      const [bg, fg] = COLORS[tile.v] ?? ['#03193d', '#ffc20a'];
      face.textContent = tile.v;
      face.style.background = bg; face.style.color = fg;
      face.style.fontSize = `calc(var(--s) * ${tile.v > 999 ? .075 : tile.v > 99 ? .09 : .11})`;
      return node;
    }

    function render(merged = [], gone = []) {
      const alive = new Set(S.cells.filter(Boolean).map(t => t.id));
      S.cells.forEach((t, i) => t && put(t, i));
      for (const t of gone) put(t, t.at);
      for (const id of merged) anim(nodes.get(id).firstChild, [{ transform: 'none' }, { transform: 'scale(1.16)', offset: .6 }, { transform: 'none' }], 260);
      for (const [id, node] of nodes) if (!alive.has(id)) {
        nodes.delete(id);
        gone.some(t => t.id === id) && !calm ? setTimeout(() => node.remove(), 130) : node.remove();
      }
      ui.score(S.points);
      undo.disabled = !before;
    }

    function finish() {
      const top = Math.max(...S.cells.map(t => t?.v ?? 0));
      const points = S.points;
      undo.disabled = true;
      ui.save(null);
      ui.end({ title: 'vol!', text: `${points} punten\nhoogste steen: ${top}`, score: points, won: top >= 2048 });
    }

    function move(dir) {
      if (ui.over) return;
      const r = slide(S.cells, dir);
      if (!r.moved) return;
      before = structuredClone(S);
      S.cells = r.cells; S.points += r.gain;
      const reached = !S.won && S.cells.some(t => t?.v >= 2048);
      add();
      if (reached) { S.won = true; ui.hint('2048! Je mag gewoon doorspelen.'); confetti(innerWidth / 2, innerHeight * .4, 70); }
      if (r.gain) buzz(10);
      render(r.merged, r.gone);
      ui.save(S);
      if (stuck(S.cells)) finish();
    }

    undo.onclick = () => {
      if (!before || ui.over) return;
      S = before; before = null;
      render(); ui.save(S);
    };

    let from = null;
    ui.listen(stage, 'pointerdown', e => { from = [e.clientX, e.clientY]; });
    ui.listen(window, 'pointermove', e => {
      if (!from) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
      from = null;
      move(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 1) : (dy < 0 ? 2 : 3));
    });
    for (const type of ['pointerup', 'pointercancel']) ui.listen(window, type, () => { from = null; });
    ui.listen(window, 'keydown', e => {
      const dir = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key);
      if (dir >= 0) { e.preventDefault(); move(dir); }
    });

    if (!S) { S = { cells: Array(16).fill(null), points: 0, next: 1, won: false }; add(); add(); ui.save(S); }
    render();
  },
});
