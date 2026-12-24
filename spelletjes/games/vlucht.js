game({
  id: 'vlucht', name: 'bananenvlucht', unit: 'punten',
  hint: 'Tik om te fladderen. Een paal voorbij is 1 punt, een banaan 2.',
  bg: '#ffc20a', fg: '#03193d',
  art: `<circle cx="72" cy="62" r="40" fill="#fff3dc"/><g fill="#052f9b"><path d="M196 0h34v44h-34zM191 36h44v14h-44zM196 126h34v40h-34zM191 116h44v14h-44z"/><path d="M296 0h34v16h-34zM291 12h44v14h-44zM296 98h34v70h-34zM291 90h44v14h-44z"/></g>
    <image href="vogel-ink.png" x="106" y="28" width="66" height="78" transform="rotate(-10 139 67)"/><g transform="translate(243 58) scale(.8)" stroke="#03193d" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${BANANA.replace('#ffc20a', '#fff3dc')}</g>`,
  start(stage, ui) {
    const canvas = el('canvas');
    stage.append(canvas);
    const c = canvas.getContext('2d');
    const bird = el('img', { src: 'vogel-ink.png' });
    const peel = new Path2D('M9 5l5-1 1 6c2 12 11 20 26 20l3 3-1 4C24 47 4 34 9 5z');
    const H = 640, X = 100, R = 21, SEA = 596; // het veld is altijd 640 hoog
    let W = 360, scale = 1;
    let y = 270, v = 0, posts = [], points = 0, time = 0, state = 'ready', fall = 0;

    const size = () => {
      const box = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5);
      canvas.width = box.width * dpr; canvas.height = box.height * dpr;
      scale = canvas.height / H; W = canvas.width / scale;
    };
    size();
    ui.listen(window, 'resize', size);

    const speed = () => Math.min(155 + points * 2, 250);
    const addPost = x => {
      const gap = Math.max(158, 205 - points * 1.2);
      const last = posts.at(-1)?.top ?? 200;
      const top = Math.max(60, Math.min(SEA - gap - 60, last + (Math.random() - .5) * 330));
      posts.push({ x, top, gap, passed: false, banana: Math.random() < .55 });
    };

    const flap = () => {
      if (state === 'dead') return;
      if (state === 'ready') { state = 'fly'; addPost(W + 60); }
      v = -430;
    };
    ui.listen(stage, 'pointerdown', e => { e.preventDefault(); flap(); });
    ui.listen(window, 'keydown', e => { if ((e.key === ' ' || e.key === 'ArrowUp') && !e.repeat && e.target.tagName !== 'BUTTON') { e.preventDefault(); flap(); } });

    const die = () => {
      state = 'dead'; v = -260; buzz(60);
      ui.end({ title: 'plons!', text: `${points} ${points === 1 ? 'punt' : 'punten'}`, score: points, wait: 900 });
    };

    function step(dt) {
      time += dt;
      if (state === 'ready') { y = 270 + Math.sin(time * 4) * 9; return; }
      v += 1450 * dt; y += v * dt;
      if (state === 'dead') { fall += dt; y = Math.min(y, SEA + 90); return; }
      const dx = speed() * dt;
      for (const p of posts) {
        p.x -= dx;
        if (p.banana && Math.hypot(p.x + 30 - X, p.top + p.gap / 2 - y) < R + 20) { p.banana = false; points += 2; buzz(12); }
        if (!p.passed && p.x + 60 < X) { p.passed = true; points++; }
        const nearX = Math.max(p.x, Math.min(X, p.x + 60)) - X;
        const inGap = Math.max(p.top, Math.min(y, p.top + p.gap));
        const reach = R * R - nearX * nearX;
        if (reach > 0 && (y - Math.sqrt(reach) < p.top || y + Math.sqrt(reach) > p.top + p.gap || inGap !== y)) return die();
      }
      if (posts.at(-1).x < W - 175) addPost(W + 60);
      if (posts[0].x < -80) posts.shift();
      if (y < R) { y = R; v = 0; }
      if (y > SEA - 8) die();
    }

    const wave = (level, amp, len, shift, color) => {
      c.fillStyle = color; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, level + Math.sin((x + shift) / len) * amp);
      c.lineTo(W + 8, H); c.fill();
    };

    function draw() {
      c.setTransform(scale, 0, 0, scale, 0, 0);
      c.fillStyle = '#ffc20a'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#fff3dc'; c.beginPath(); c.arc(W * .74, 150, 62, 0, 7); c.fill();
      wave(SEA - 34, 9, 38, time * 20, '#85bf43');
      for (const p of posts) {
        const low = p.top + p.gap;
        c.fillStyle = '#052f9b';
        c.fillRect(p.x + 5, 0, 50, p.top - 10); c.fillRect(p.x + 5, low + 10, 50, H);
        c.fillStyle = '#03193d';
        c.fillRect(p.x + 43, 0, 12, p.top - 10); c.fillRect(p.x + 43, low + 10, 12, H);
        c.fillStyle = '#fff3dc';
        c.beginPath(); c.roundRect(p.x, p.top - 18, 60, 18, 4); c.roundRect(p.x, low, 60, 18, 4); c.fill();
        if (p.banana) {
          c.save(); c.translate(p.x + 6, p.top + p.gap / 2 - 24 + Math.sin(time * 5 + p.top) * 4);
          c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#03193d'; c.stroke(peel); c.fillStyle = '#fff3dc'; c.fill(peel); c.restore();
        }
      }
      if (bird.complete && bird.naturalWidth) {
        c.save(); c.translate(X, y);
        c.rotate(state === 'dead' ? fall * 6 : Math.max(-.4, Math.min(.7, v / 900)));
        c.drawImage(bird, -28, -35, 56, 66); c.restore();
      }
      wave(SEA, 6, 24, time * 60 + 40, '#052f9b');
      wave(SEA + 20, 5, 30, time * 90, '#03193d');
      if (state === 'ready') {
        c.fillStyle = '#03193d'; c.textAlign = 'center'; c.font = "900 34px 'Helvetica Neue', Arial, sans-serif";
        c.fillText('tik om te vliegen', W / 2, 400);
      }
    }

    ui.loop(dt => {
      for (let i = 0; i < 4; i++) step(dt / 4);
      ui.score(points);
      draw();
    });
  },
});
