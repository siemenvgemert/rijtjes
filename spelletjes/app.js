const $ = id => document.getElementById(id);
const el = (tag, props) => Object.assign(document.createElement(tag), props);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const anim = (node, frames, options) => calm ? null : node.animate(frames, options);
const shake = node => anim(node, [0, -10, 9, -7, 4, 0].map(x => ({ transform: `translateX(${x}px)` })), 400);
const buzz = ms => navigator.vibrate?.(ms);

const store = {
  get(key) { try { return JSON.parse(localStorage.getItem('spelletjes.' + key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('spelletjes.' + key, JSON.stringify(value)); } catch { /* privémodus */ } },
};

// Getekende symbolen, op een vlak van 48 x 48.
const BANANA = '<path d="M9 5l5-1 1 6c2 12 11 20 26 20l3 3-1 4C24 47 4 34 9 5z" fill="#ffc20a"/><path d="M9 5l5-1 1 6-5 1zM41 30l3 3-1 4-4-1z" fill="#03193d"/>';
const svg = (inner, box = '0 0 48 48') => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;

/* Een spel meldt zich aan met game({...}):
   id, name, hint   naam in de URL, titel en uitleg
   bg, fg           kleuren van kaart en scherm
   art              tekening op de kaart (binnenkant van een svg van 160 x 160; de eerste kaart 340 x 160)
   unit, low        woord bij de score, en low: true als een lagere score beter is
   start(stage, ui) bouwt het spel op in stage
   href             in plaats van start: een spel met een eigen pagina */
const GAMES = [];
const game = def => GAMES.push(def);

let current = null, stops = [];

function makeUi(def) {
  let over = false;
  return {
    get over() { return over; },
    score(value) { $('score').textContent = value; },
    hint(text) { $('hint').textContent = text; },
    load: () => store.get('state.' + def.id),
    save: state => store.set('state.' + def.id, state),
    // Alles hieronder stopt vanzelf als je het spel verlaat.
    after(ms, fn) { const t = setTimeout(fn, ms); stops.push(() => clearTimeout(t)); return t; },
    listen(target, type, fn, options) { target.addEventListener(type, fn, options); stops.push(() => target.removeEventListener(type, fn, options)); },
    loop(fn) {
      let raf, last = 0;
      const step = now => {
        const dt = last ? Math.min((now - last) / 1000, .05) : 0; // na een pauze niet inhalen
        last = now;
        raf = requestAnimationFrame(step);
        if (fn(dt) === false) cancelAnimationFrame(raf);
      };
      raf = requestAnimationFrame(step);
      stops.push(() => cancelAnimationFrame(raf));
    },
    // score: null betekent verloren zonder score.
    end({ title, text, score = null, won = false, wait = 500 }) {
      if (over) return;
      over = true;
      const best = store.get('best.' + def.id);
      const record = score !== null && score > 0 && (best === null || (def.low ? score < best : score > best));
      if (record) { store.set('best.' + def.id, score); $('best').textContent = score; }
      this.after(wait, () => {
        $('dlgTitle').textContent = title;
        $('dlgText').textContent = text + (record ? '\nnieuw record!' : '');
        $('dlg').showModal();
        $('dlg').style.pointerEvents = 'none'; // een late tik uit het spel mag geen knop raken
        this.after(350, () => { $('dlg').style.pointerEvents = ''; });
        anim($('dlg'), [{ transform: 'scale(.6) translateY(60px)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1 }, { transform: 'none' }], 340);
        if (won || record) this.after(380, () => confetti(innerWidth / 2, innerHeight * .35, 60));
      });
    },
  };
}

function confetti(x, y, amount) {
  if (calm) return;
  const layer = $('dlg').open ? $('dlg') : document.body;
  const colors = ['#85bf43', '#ffc20a', '#fff3dc', '#fa401c'];
  for (let i = 0; i < amount; i++) {
    const piece = el('i', { className: 'confetti' });
    Object.assign(piece.style, { left: `${x}px`, top: `${y}px`, background: colors[i % colors.length] });
    layer.append(piece);
    const angle = Math.random() * 2 * Math.PI, reach = 60 + Math.random() * 180;
    const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach - 120;
    piece.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: .5 },
      { transform: `translate(${dx * 1.2}px, ${dy + 340}px) rotate(${Math.random() * 1440}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 700, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' })
      .onfinish = () => piece.remove();
  }
}

function paint(bg, fg) {
  document.body.style.setProperty('--bg', bg);
  document.documentElement.style.setProperty('--bg', bg);
  document.body.style.setProperty('--fg', fg);
  document.querySelector('meta[name=theme-color]').content = bg;
}

function leave() {
  stops.forEach(stop => stop());
  stops = [];
  if ($('dlg').open) $('dlg').close();
  $('dlg').style.pointerEvents = '';
  $('stage').replaceChildren();
}

function home() {
  leave();
  current = null;
  paint('#052f9b', '#fff3dc');
  document.body.className = '';
  $('play').hidden = true;
  $('home').hidden = false;
  $('cards').replaceChildren(...GAMES.map((g, i) => {
    const best = store.get('best.' + g.id);
    const b = el('button', { className: 'card', onclick: () => { g.href ? location.assign(g.href) : location.hash = g.id; } });
    b.classList.toggle('wide', !i || !!g.href);
    b.style.setProperty('--bg', g.bg);
    b.style.setProperty('--fg', g.fg);
    b.innerHTML = `<svg viewBox="0 0 ${i && !g.href ? 160 : 340} 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g.art}</svg>`;
    const label = el('span', { textContent: g.name });
    if (best !== null) label.append(el('small', { textContent: `record ${best}` }));
    b.append(label);
    return b;
  }));
}

function play(def, fresh) {
  leave();
  current = def;
  if (fresh) store.set('state.' + def.id, null);
  paint(def.bg, def.fg);
  document.body.className = def.id;
  $('home').hidden = true;
  $('play').hidden = false;
  $('name').textContent = def.name;
  $('unit').textContent = def.unit;
  $('hint').textContent = def.hint;
  $('score').textContent = 0;
  $('best').textContent = store.get('best.' + def.id) ?? '–';
  def.start($('stage'), makeUi(def));
}

function route() {
  const def = GAMES.find(g => g.start && g.id === location.hash.slice(1));
  def ? play(def) : home();
}

const goHome = () => { location.hash = ''; };

function boot() {
  $('back').onclick = $('others').onclick = goHome;
  $('again').onclick = $('retry').onclick = () => play(current, true);
  $('dlg').oncancel = e => { e.preventDefault(); goHome(); };
  addEventListener('hashchange', route);
  route();
  setupInstall();
  if ('serviceWorker' in navigator && self === top) navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Android geeft een installatievraag; op de iPhone gaat het via het deelmenu.
function setupInstall() {
  if (self !== top || matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
  const button = $('install');
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    button.hidden = false;
    button.onclick = () => { e.prompt(); button.hidden = true; };
  });
  if (/iPhone|iPad/.test(navigator.userAgent)) {
    button.hidden = false;
    button.onclick = () => {
      const tip = el('dialog', { innerHTML: '<img src="icon-512.png" alt=""><h2>op je beginscherm</h2><p>Tik in Safari op het deelteken en kies ‘Zet op beginscherm’.</p><button class="btn primary">oké</button>' });
      tip.querySelector('button').onclick = () => tip.remove();
      document.body.append(tip);
      tip.showModal();
    };
  }
}
