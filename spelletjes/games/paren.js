game({
  id: 'paren', name: 'paren', unit: 'beurten', low: true,
  hint: 'Draai steeds twee kaarten om. Vind alle paren in zo min mogelijk beurten.',
  bg: '#fa401c', fg: '#03193d',
  art: `<g transform="rotate(-9 60 60)"><rect x="24" y="18" width="58" height="68" rx="8" fill="#03193d"/><image href="vogel.png" x="39" y="34" width="29" height="34"/></g>
    <g transform="rotate(8 112 70)"><rect x="82" y="30" width="58" height="68" rx="8" fill="#fff3dc"/><g transform="translate(91 43) scale(.85)">${BANANA}</g></g>`,
  start(stage, ui) {
    const SYMBOLS = [
      ['vogel', '<image href="vogel-ink.png" x="6" y="2" width="37" height="44"/>'],
      ['banaan', BANANA],
      ['zon', `<circle cx="24" cy="24" r="10" fill="#ffc20a"/><g stroke="#ffc20a" stroke-width="5" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M24 7V4" transform="rotate(${a} 24 24)"/>`).join('')}</g>`],
      ['golven', '<path d="M3 14q7-9 14 0t14 0 14 0M3 26q7-9 14 0t14 0 14 0M3 38q7-9 14 0t14 0 14 0" fill="none" stroke="#052f9b" stroke-width="5" stroke-linecap="round"/>'],
      ['ster', '<path d="M24 3l6.5 13.5L45 18.500 34.500 29 37 44 24 36.500 11 44l2.500-15L3 18.500l14.500-2z" fill="#fa401c"/>'],
      ['hart', '<path d="M24 43C2 27 2 7 14 7c6 0 9 4 10 8 1-4 4-8 10-8 12 0 12 20-10 36z" fill="#fa401c"/>'],
      ['vis', '<path d="M3 24C10 10 26 10 34 22l11-9v22l-11-9C26 38 10 38 3 24z" fill="#052f9b"/><circle cx="13" cy="22" r="2.500" fill="#fff3dc"/>'],
      ['maan', '<path d="M32 4a21 21 0 1 0 12 28A18 18 0 0 1 32 4z" fill="#03193d"/>'],
      ['bliksem', '<path d="M29 2L8 27h13l-4 19 23-27H26z" fill="#ff8a00"/>'],
      ['boot', '<path d="M22 4v25H7zM26 9l14 20H26z" fill="#fa401c"/><path d="M4 33h40c-2 7-6 11-12 11H15C9 44 6 40 4 33z" fill="#03193d"/>'],
    ];
    const deck = shuffle([...SYMBOLS.keys(), ...SYMBOLS.keys()]);
    let open = [], turns = 0, found = 0, closing = null;
    const grid = el('div', { className: 'pairs' });
    stage.append(grid);

    const show = (card, up) => {
      card.classList.toggle('open', up);
      card.ariaLabel = up ? SYMBOLS[card.symbol][0] : `kaart ${card.index + 1}, dicht`;
    };
    const close = () => {
      clearTimeout(closing); closing = null;
      open.forEach(card => show(card, false)); open = [];
    };

    deck.forEach((symbol, index) => {
      const card = el('button', { className: 'pair', symbol, index });
      card.innerHTML = `<span><i class="front"></i>${svg(SYMBOLS[symbol][1])}</span>`;
      show(card, false);
      card.onclick = () => {
        if (card.classList.contains('done')) return;
        if (open.length === 2) close(); // niet wachten: doorspelen mag meteen
        if (open.includes(card)) return;
        show(card, true); open.push(card);
        if (open.length < 2) return;
        ui.score(++turns);
        if (open[0].symbol !== open[1].symbol) { closing = ui.after(950, close); return; }
        const pair = open; open = []; found++;
        buzz(15);
        ui.after(300, () => pair.forEach(p => {
          p.classList.add('done');
          anim(p, [{ transform: 'none' }, { transform: 'scale(1.14) rotate(-4deg)' }, { transform: 'none' }], 320);
        }));
        if (found === SYMBOLS.length) ui.end({ title: 'alles gevonden!', text: `in ${turns} beurten`, score: turns, won: true, wait: 1000 });
      };
      grid.append(card);
    });
  },
});
