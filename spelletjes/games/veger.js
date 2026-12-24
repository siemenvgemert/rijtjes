game({
  id: 'veger', name: 'schillenveger', unit: 'sec', low: true,
  hint: 'Open alle vakken zonder uit te glijden. Een getal telt de bananenschillen eromheen.',
  bg: '#fff3dc', fg: '#03193d',
  art: `<g fill="#03193d"><rect x="16" y="14" width="40" height="40" rx="6"/><rect x="60" y="14" width="40" height="40" rx="6" fill="#fa401c"/><rect x="104" y="14" width="40" height="40" rx="6"/><rect x="104" y="58" width="40" height="40" rx="6"/></g>
    <g transform="translate(66 20) scale(.6)">${BANANA}</g><g font-family="Helvetica Neue, Arial, sans-serif" font-weight="900" font-size="28" text-anchor="middle"><text x="36" y="88" fill="#0632aa">1</text><text x="80" y="88" fill="#3c7a12">2</text></g>
    <path d="M119 88V67l14 6-14 7" fill="#ffc20a" stroke="#ffc20a" stroke-width="3" stroke-linejoin="round"/>`,
  start(stage, ui) {
    const W = 9, H = 12, COUNT = 16;
    const FLAG = svg('<path d="M14 44V6l24 11-24 11" fill="#ffc20a" stroke="#ffc20a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>');
    const open = new Set(), flags = new Set();
    let peels = null, time = 0, flagMode = false;

    const field = el('div', { className: 'field' });
    const cells = Array.from({ length: W * H }, (_, i) => el('button', { className: 'cell', ariaLabel: `rij ${Math.floor(i / W) + 1}, vak ${i % W + 1}, dicht` }));
    const where = i => `rij ${Math.floor(i / W) + 1}, vak ${i % W + 1}, `;
    field.append(...cells);
    const tools = el('div', { className: 'tools' });
    const flagButton = el('button', { className: 'btn', onclick: () => { flagMode = !flagMode; label(); } });
    tools.append(flagButton);
    stage.append(field, tools);
    const label = () => {
      flagButton.ariaPressed = flagMode;
      flagButton.textContent = `${flagMode ? 'vlaggen aan' : 'vlaggen uit'} · nog ${COUNT - flags.size}`;
    };
    label();

    function toggleFlag(i) {
      if (open.has(i) || ui.over) return;
      flags.has(i) ? flags.delete(i) : flags.add(i);
      cells[i].innerHTML = flags.has(i) ? FLAG : '';
      cells[i].ariaLabel = where(i) + (flags.has(i) ? 'vlag' : 'dicht');
      buzz(20); label();
    }

    function show(i) {
      open.add(i);
      const n = around(i, W, H).filter(a => peels.has(a)).length;
      cells[i].className = `cell open n${n}`;
      cells[i].textContent = n || '';
      cells[i].ariaLabel = where(i) + (n || 'leeg');
    }

    function lose(i) {
      buzz(80);
      for (const p of peels) { cells[p].innerHTML = svg(BANANA); cells[p].ariaLabel = where(p) + 'bananenschil'; }
      cells[i].className = 'cell open peel';
      shake(field);
      ui.end({ title: 'uitgegleden!', text: 'over een bananenschil', wait: 1300 });
    }

    function tap(i) {
      if (ui.over) return;
      if (flagMode && !open.has(i)) return toggleFlag(i);
      if (flags.has(i)) return;
      peels ??= layPeels(W, H, COUNT, i);
      let list;
      if (open.has(i)) { // tik op een getal: open de buren als alle vlaggen staan
        const near = around(i, W, H);
        if (near.filter(n => flags.has(n)).length !== near.filter(n => peels.has(n)).length) return;
        list = near.filter(n => !flags.has(n) && !open.has(n));
      } else list = [i];
      const slip = list.find(n => peels.has(n));
      if (slip !== undefined) return lose(slip);
      for (const n of list) reveal(n, peels, open, flags, W, H).forEach(show);
      if (open.size === W * H - COUNT) {
        const seconds = Math.max(1, Math.round(time));
        ui.end({ title: 'schoon!', text: `in ${seconds} seconden`, score: seconds, won: true });
      }
    }

    // Lang indrukken zet een vlag, kort tikken opent.
    let hold = null, held = false;
    const at = e => cells.indexOf(e.target.closest('.cell'));
    const release = () => clearTimeout(hold);
    ui.listen(field, 'pointerdown', e => {
      const i = at(e); held = false; release();
      if (i >= 0 && e.button === 0) hold = ui.after(380, () => { held = true; toggleFlag(i); });
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) ui.listen(field, type, release);
    ui.listen(field, 'click', e => { const i = at(e); if (i >= 0 && !held) tap(i); held = false; });
    ui.listen(field, 'contextmenu', e => { e.preventDefault(); const i = at(e); if (i >= 0 && e.pointerType === 'mouse') toggleFlag(i); });

    ui.loop(dt => {
      if (ui.over) return false;
      if (peels) { time += dt; ui.score(Math.round(time)); }
    });
  },
});
