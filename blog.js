/* © 2027 Andrei Dorofte. All rights reserved. */
/* Click Lily and a circle of things opens around her. Choose one and she wears it; choose it again and it comes off. */
(() => {
  const hello = document.querySelector('.hello'), pet = hello.querySelector('button.lily'), says = hello.querySelector('.says'), ring = hello.querySelector('.ring');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const things = [...ring.children], worn = n => hello.querySelector(`[data-worn="${n}"]`);
  const SAYS = { chef: 'I’m cooking', sushi: '🍣' };
  let on = 'neo', gone = 0, touched = false;

  const open = yes => { hello.classList.toggle('open', yes); pet.setAttribute('aria-expanded', yes); };
  function show(n) { // one thing at a time; '' is nothing at all
    if (on) { worn(on).classList.remove('on'); gone = performance.now(); }
    on = n;
    if (n) worn(n).classList.add('on');
    hello.classList.toggle('cooking', n === 'chef');
    hello.classList.toggle('sushi', n === 'sushi');
    hello.classList.toggle('neo', n === 'neo');
    if (n === 'neo') rain();
    says.textContent = '';
    if (SAYS[n]) { const s = document.createElement('span'); s.textContent = SAYS[n]; says.append(s); }
  }
  const press = n => things.forEach(b => b.setAttribute('aria-pressed', b.dataset.thing === n));

  // the falling code: drawn small, 20 times a second, and only while she is Neo
  const code = hello.querySelector('.code'), pen = code.getContext('2d'), GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ0123456789';
  let raining = 0;
  function rain() {
    const W = code.clientWidth, H = code.clientHeight, d = Math.min(devicePixelRatio, 2), step = Math.max(11, W / 30), rows = Math.ceil(H / step);
    code.width = W * d; code.height = H * d; pen.scale(d, d);
    pen.font = `600 ${step * .92}px ui-monospace, Menlo, monospace`; pen.textAlign = 'center';
    const any = () => GLYPHS[Math.random() * GLYPHS.length | 0];
    const drops = Array.from({ length: Math.ceil(W / step) }, () => ({ y: Math.random() * rows * 1.6 - rows * .6, v: .22 + Math.random() * .4, n: 7 + Math.random() * 9 | 0, g: Array.from({ length: rows + 1 }, any) }));
    const me = ++raining; let last = -99;
    const draw = t => {
      if (me !== raining || (on !== 'neo' && t - gone > 700)) return;
      if (!calm.matches) requestAnimationFrame(draw);
      if (t - last < 50 || code.getBoundingClientRect().bottom < 0) return;
      last = t;
      const dark = document.documentElement.classList.contains('dark');
      pen.clearRect(0, 0, W, H);
      drops.forEach((c, i) => {
        const top = c.y | 0;
        for (let k = 0; k < c.n; k++) {
          const row = top - k;
          if (row < 0 || row > rows) continue;
          pen.globalAlpha = k ? .8 * (1 - k / c.n) : 1;
          pen.fillStyle = dark ? (k ? '#2ee66f' : '#d9ffe5') : (k ? '#0f9a4a' : '#04602a');
          pen.fillText(c.g[row], (i + .5) * step, (row + 1) * step);
        }
        if (Math.random() < .2) c.g[Math.random() * rows | 0] = any();
        if ((c.y += c.v) - c.n > rows) { c.y = -Math.random() * 6; c.v = .22 + Math.random() * .4; }
      });
    };
    requestAnimationFrame(draw);
  }

  const DROPS = ['glasses', 'neo']; // these two slide down onto her nose
  function land(n, wait) { // wait is for the page opening: no hearts then, only the glasses
    if (!calm.matches) {
      // the glasses come down in steps, like in the meme; anything else drops and bounces
      if (DROPS.includes(n)) worn(n).animate([{ transform: 'translateY(-420%)', opacity: 0 }, { opacity: 1, offset: .12 }, { transform: 'none' }], { duration: 1500, delay: wait || 0, fill: 'backwards', easing: n === 'neo' ? 'cubic-bezier(.3,0,.2,1)' : 'steps(18)' });
      else worn(n).animate([{ transform: 'translateY(-34%) scale(.96,1.06)' }, { transform: 'scale(1.1,.84)', offset: .38 }, { transform: 'translateY(-9%) scale(.98,1.03)', offset: .64 }, { transform: 'scale(1.03,.96)', offset: .84 }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' });
    }
    if (!wait) setTimeout(() => pet.dispatchEvent(new Event('gift')), DROPS.includes(n) && !calm.matches ? 1400 : 0);
  }
  // it goes from its place in the circle to its place on her, over the top
  function fly(n, then) {
    if (calm.matches || DROPS.includes(n)) { then(); return; }
    const svg = ring.querySelector('.' + n + ' svg'), a = svg.getBoundingClientRect(), b = (n === 'sushi' ? pet.querySelector('.board').querySelector('.nigiri') : worn(n)).getBoundingClientRect(), c = svg.cloneNode(true);
    c.setAttribute('class', 'flying');
    Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
    hello.append(c);
    const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2, s = Math.min(b.width / a.width, b.height / a.height);
    c.animate([
      { transform: 'none', easing: 'cubic-bezier(.3,.6,.6,1)' },
      { transform: `translate(${x * .5}px,${Math.min(y, 0) - 46}px) scale(${(1 + s) / 2}) rotate(${x > 0 ? 14 : -14}deg)`, easing: 'cubic-bezier(.4,0,.7,.5)' },
      { transform: `translate(${x}px,${y}px) scale(${s})` },
    ], { duration: 460 }).onfinish = () => { c.remove(); then(); };
  }
  function off(fling) {
    const n = on, g = n && worn(n);
    if (!n) return;
    press('');
    if (calm.matches) { show(''); return; }
    hello.classList.remove('cooking', 'sushi');
    g.animate(fling ? [{ transform: 'none', opacity: 1 }, { transform: 'translate(70%,-130%) rotate(160deg)', opacity: 1, offset: .5 }, { transform: 'translate(150%,60%) rotate(380deg)', opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-45%)', opacity: 0 }], { duration: fling ? 800 : 260, easing: 'ease-in' }).onfinish = () => { if (on === n) show(''); };
  }

  let turn = 0;
  things.forEach(b => b.addEventListener('click', () => {
    const n = b.dataset.thing, mine = ++turn;
    if (!hello.classList.contains('open')) return;
    if (on === n) off();
    else { press(n); fly(n, () => { if (mine === turn) { show(n); land(n); } }); }
    if (ring.contains(document.activeElement)) pet.focus({ preventScroll: true });
    open(false);
  }));
  pet.addEventListener('click', () => { touched = true; open(!hello.classList.contains('open')); });
  addEventListener('pointerdown', e => { touched = true; if (!ring.contains(e.target) && !pet.contains(e.target)) open(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && hello.classList.contains('open')) { open(false); pet.focus({ preventScroll: true }); } });
  pet.addEventListener('wild', () => off(true)); // rub her fast for long enough and it goes flying

  land('neo', 500); rain();
  const again = () => { if (on === 'neo') rain(); };
  let wide = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; again(); } }); // not when a phone hides its address bar
  document.getElementById('mode').addEventListener('click', () => { if (calm.matches) again(); });
  // the circle peeks out once when the page opens, so people know it is there
  if (!calm.matches) setTimeout(() => { if (touched || scrollY > 40) return; open(true); setTimeout(() => { if (!touched) open(false); }, 1500); }, 2500);

  // the game is its own small file, fetched only when someone wants to play
  const game = () => import('./game.js?v=19'), start = document.getElementById('play');
  start.addEventListener('pointerenter', game, { once: true });
  start.addEventListener('click', () => game().then(g => g.default()));
})();
