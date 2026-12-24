game({
  id: 'vang', name: 'vang de vogel', unit: 'punten',
  hint: 'Tik in 30 seconden zoveel mogelijk witte vogels. Een boze zwarte kost 3 punten.',
  bg: '#6fa832', fg: '#03193d',
  art: `<ellipse cx="50" cy="96" rx="38" ry="15" fill="#35621a"/><ellipse cx="124" cy="58" rx="30" ry="12" fill="#35621a"/>
    <svg x="18" y="14" width="64" height="84" viewBox="0 0 64 84"><image href="vogel.png" x="0" y="4" width="64" height="76"/></svg>
    <svg x="102" y="12" width="46" height="46" viewBox="0 0 46 46"><image href="vogel-ink.png" x="0" y="4" width="46" height="54"/><path d="M15 17l10 6" stroke="#fa401c" stroke-width="4" stroke-linecap="round"/></svg>`,
  start(stage, ui) {
    const TIME = 30;
    const GOOD = svg('<image href="vogel.png" width="200" height="236"/>', '0 0 200 236');
    const BAD = svg('<image href="vogel-ink.png" width="200" height="236"/><circle cx="112" cy="83" r="9" fill="#fa401c"/><path d="M84 56l46 20" stroke="#fa401c" stroke-width="13" stroke-linecap="round"/>', '0 0 200 236');
    let left = TIME, points = 0, wait = .6;

    const bar = el('div', { className: 'time' });
    const fill = el('i');
    bar.append(fill);
    const grid = el('div', { className: 'nests' });
    const nests = Array.from({ length: 9 }, (_, i) => {
      const node = el('button', { className: 'nest', ariaLabel: `nest ${i + 1}, leeg` });
      node.append(el('div'));
      const nest = { node, up: false, bad: false, timer: 0, rest: 0, i };
      const hit = e => {
        e.preventDefault();
        if (!nest.up || ui.over) return;
        const gain = nest.bad ? -3 : 1;
        points = Math.max(0, points + gain);
        ui.score(points);
        buzz(nest.bad ? 60 : 12);
        pop(node, gain);
        if (nest.bad) shake(grid);
        node.classList.add('hit');
        hide(nest);
      };
      node.addEventListener('pointerdown', hit);
      node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') hit(e); });
      return nest;
    });
    grid.append(...nests.map(n => n.node));
    stage.append(bar, grid);

    function pop(node, gain) {
      const box = node.getBoundingClientRect();
      const note = el('b', { textContent: gain > 0 ? '+1' : '−3' });
      Object.assign(note.style, { position: 'fixed', left: `${box.x + box.width / 2 - 18}px`, top: `${box.y + 10}px`, fontSize: '32px', fontWeight: 900, pointerEvents: 'none', color: gain > 0 ? '#fff3dc' : '#03193d', zIndex: 5 });
      document.body.append(note);
      const flight = anim(note, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-46px)', opacity: 0 }], 550);
      if (flight) flight.onfinish = () => note.remove(); else setTimeout(() => note.remove(), 400);
    }

    function hide(nest) {
      nest.up = false; nest.rest = .35; // even leeg laten, anders wisselt de vogel in beeld
      nest.node.classList.remove('up');
      nest.node.ariaLabel = `nest ${nest.i + 1}, leeg`;
    }

    ui.loop(dt => {
      left -= dt;
      fill.style.transform = `scaleX(${Math.max(0, left / TIME)})`;
      for (const n of nests) {
        n.rest -= dt;
        if (n.up && (n.timer -= dt) <= 0) hide(n);
      }
      if (left <= 0) {
        nests.forEach(hide);
        ui.end({ title: 'tijd!', text: `${points} ${points === 1 ? 'punt' : 'punten'}`, score: points });
        return false;
      }
      if ((wait -= dt) > 0) return;
      const pace = left / TIME; // van 1 naar 0: steeds sneller
      wait = .3 + pace * .4;
      const free = nests.filter(n => !n.up && n.rest <= 0);
      if (!free.length) return;
      const n = free[Math.floor(Math.random() * free.length)];
      n.bad = Math.random() < .22; n.up = true; n.timer = .7 + pace * .55;
      n.node.firstChild.innerHTML = n.bad ? BAD : GOOD;
      n.node.ariaLabel = `nest ${n.i + 1}, ${n.bad ? 'boze vogel' : 'vogel'}`;
      n.node.classList.remove('hit');
      n.node.classList.add('up');
    });
  },
});
