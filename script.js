(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-js]').forEach(el => el.hidden = false);

  /* ---------- the weights, set by hand. Each row sums to 1. ---------- */
  const HEADS = {
    first: { label: 'First principles', start: 'what', rows: {
      The: 'models .7 attention .3', models: 'attention .6 have .25 The .15', have: 'models .55 attention .45', attention: 'covered .5 models .35 what .15',
      covered: 'attention .7 models .3', I: 'what .45 work .3 prove .25', work: 'what .5 out .3 I .2', out: 'what .6 work .4',
      what: 'build .34 work .24 prove .18 I .14 out .1', to: 'what .6 build .4', build: 'what .6 prove .4', run: 'I .55 what .45',
      the: 'agents .6 what .4', agents: 'what .5 run .3 I .2', that: 'agents .6 build2 .4', build2: 'what .55 it .25 agents .2',
      it: 'what .75 build .25', and: 'prove .6 what .4', prove: 'works .45 it2 .3 what .25', it2: 'what .6 build .4',
      works: 'prove .5 what .35 it2 .15' } },
    product: { label: 'Product', start: 'build', rows: {
      The: 'models .8 build .2', models: 'build .5 attention .3 works .2', have: 'models .6 build .4', attention: 'build .4 what .35 covered .25',
      covered: 'attention .6 models .4', I: 'build .4 work .35 what .25', work: 'build .45 what .35 I .2', out: 'work .55 what .45',
      what: 'build .5 works .3 I .2', to: 'build .7 what .3', build: 'what .36 prove .24 works .2 I .12 work .08', run: 'agents .5 build2 .3 I .2',
      the: 'agents .7 build2 .3', agents: 'build2 .55 run .25 works .2', that: 'build2 .6 agents .4', build2: 'it .4 what .35 works .25',
      it: 'build .55 what .45', and: 'prove .55 works .45', prove: 'works .55 it2 .25 build .2', it2: 'build .55 works .45',
      works: 'build .42 prove .36 what .22' } },
    agents: { label: 'Agents', start: 'agents', rows: {
      The: 'models .75 agents .25', models: 'agents .5 attention .35 run .15', have: 'models .55 agents .45', attention: 'models .5 agents .35 covered .15',
      covered: 'models .6 attention .4', I: 'run .55 agents .3 prove .15', work: 'run .5 agents .35 I .15', out: 'work .5 run .5',
      what: 'build2 .5 agents .3 I .2', to: 'build .5 run .5', build: 'agents .5 build2 .3 what .2', run: 'agents .6 I .4',
      the: 'agents .8 run .2', agents: 'run .34 build2 .26 prove .16 models .14 I .1', that: 'agents .7 build2 .3', build2: 'agents .55 it .25 run .2',
      it: 'build2 .6 agents .4', and: 'run .5 prove .5', prove: 'works .4 agents .35 I .25', it2: 'build2 .55 agents .45',
      works: 'prove .5 agents .3 it2 .2' } }
  };

  const h1 = document.getElementById('sentence');
  const readout = document.getElementById('readout');
  const text = h1.textContent.trim();
  const seen = {};
  const keys = text.split(' ').map(t => {
    let k = t.replace(/[.,]/g, '');
    seen[k] = (seen[k] || 0) + 1;
    return seen[k] > 1 ? k + seen[k] : k;   // the second "build" is build2
  });
  const shown = k => k.replace(/\d/, '');

  h1.innerHTML = '';
  h1.setAttribute('aria-label', text);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  h1.append(svg);

  /* The heading keeps its plain text as its label. The words are one tab stop, with arrow keys inside. */
  const group = document.createElement('span');
  group.className = 'words';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Words in the sentence. Use the arrow keys to see what each one attends to.');
  const words = {};
  text.split(' ').forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'w'; b.textContent = t; b.tabIndex = -1;
    b.dataset.k = keys[i];
    words[keys[i]] = b;
    group.append(b, ' ');
  });
  h1.append(group);

  /* Weight changes must not move the words: letter-spacing absorbs the difference in width. */
  const REST = 570;
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0';
  probe.setAttribute('aria-hidden', 'true');
  h1.append(probe);
  const cache = new Map();
  const widthEm = (t, w) => {
    const id = t + w;
    if (!cache.has(id)) {
      probe.style.fontWeight = w; probe.textContent = t;
      cache.set(id, probe.getBoundingClientRect().width / parseFloat(getComputedStyle(h1).fontSize));
    }
    return cache.get(id);
  };
  const setWeight = (b, w) => {
    const t = b.textContent;
    b.style.fontWeight = w;
    b.style.letterSpacing = (-0.014 + (widthEm(t, REST) - widthEm(t, w)) / t.length).toFixed(4) + 'em';
  };

  let head = 'first', current = 'what', picked = false;

  const row = k => HEADS[head].rows[k].split(' ').reduce((a, v, i, all) => (i % 2 ? a : [...a, [v, +all[i + 1]]]), []);

  function draw(animate) {
    const box = h1.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(h1).fontSize);
    const at = k => {
      const r = words[k].getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height * .56, w: r.width, h: r.height };
    };
    const s = at(current);
    svg.replaceChildren();
    row(current).forEach(([k, w], i) => {
      const t = at(k);
      const dy = t.y - s.y, lh = s.h;
      let d;
      if (Math.abs(dy) < lh * .5) {
        const dip = (s.y + lh * 1.2 < box.height ? 1 : -1) * lh * (.95 + Math.min(.5, Math.abs(t.x - s.x) / box.width));
        d = `M${s.x} ${s.y}C${s.x} ${s.y + dip} ${t.x} ${t.y + dip} ${t.x} ${t.y}`;
      } else {
        const c = Math.sign(dy) * Math.max(Math.abs(dy) * .52, lh * .62);
        d = `M${s.x} ${s.y}C${s.x} ${s.y + c} ${t.x} ${t.y - c} ${t.x} ${t.y}`;
      }
      const p = document.createElementNS(svg.namespaceURI, 'path');
      p.setAttribute('d', d);
      p.style.strokeWidth = Math.max(2.5, w * fs * 1.15);
      svg.append(p);
      if (animate && !still.matches) {
        const n = p.getTotalLength();
        p.style.strokeDasharray = `${n} ${n + fs}`;
        const a = p.animate([{ strokeDashoffset: n }, { strokeDashoffset: 0 }],
          { duration: animate === 'slow' ? 1100 : 380, delay: animate === 'slow' ? 250 + i * 110 : 0, easing: 'cubic-bezier(.3,.1,.1,1)', fill: 'backwards' });
        a.finished.then(() => p.style.strokeDasharray = '', () => {});
      }
    });
  }

  /* Measure settled words: a ribbon drawn mid-transition would miss its word. */
  function settle(animate) {
    cache.clear();
    h1.classList.add('settle');
    show(current, animate);
    void h1.offsetWidth;
    h1.classList.remove('settle');
  }

  function show(k, animate = true) {
    current = k;
    const r = row(k), max = r[0][1], w = Object.fromEntries(r);
    for (const id in words) {
      const b = words[id], on = id === k;
      b.setAttribute('aria-pressed', on);
      b.tabIndex = on ? 0 : -1;
      setWeight(b, on ? 760 : w[id] ? Math.round(560 + 290 * w[id] / max) : 330);
    }
    readout.innerHTML = `<b>${shown(k)}</b> attends to ` +
      r.map(([id, v]) => `<b>${shown(id)}</b>&nbsp;${v.toFixed(2).slice(1)}`).join(', ') + '.';
    draw(animate);
  }

  function setHead(h, animate = true) {
    head = h;
    document.body.dataset.head = h;
    document.querySelectorAll('[name=head-hero]').forEach(i => i.checked = i.value === h);
    document.querySelector('meta[name=theme-color]').content = { first: '#ffc917', product: '#ffb0c8', agents: '#8fd6f5' }[h];
    show(picked ? current : HEADS[h].start, animate);
  }

  /* The CV has its own switch, and says in words what it has highlighted. */
  const cv = document.getElementById('startups'), cvread = document.getElementById('cvread');
  function setCv(h, say) {
    cv.dataset.head = h;
    const attr = { first: 'a', product: 'p', agents: 'g' }[h], top = [];
    cv.querySelectorAll('mark').forEach(m => {
      const w = m.dataset[attr] || 0;
      m.style.setProperty('--w', w);
      if (+w === 1) top.push(m.textContent);
    });
    if (say) cvread.textContent = 'Weighs most: ' + top.join('; ') + '.';
  }

  group.addEventListener('pointerover', e => {
    const b = e.target.closest('.w');
    if (b && e.pointerType === 'mouse' && b.dataset.k !== current) show(b.dataset.k);
  });
  group.addEventListener('click', e => {
    const b = e.target.closest('.w');
    if (b) { picked = true; if (b.dataset.k !== current) show(b.dataset.k); }
  });
  group.addEventListener('keydown', e => {
    const i = keys.indexOf(current);
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: keys.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const k = keys[(to + keys.length) % keys.length];
    picked = true; show(k); words[k].focus();
  });
  document.querySelectorAll('[name=head-hero]').forEach(i => i.addEventListener('change', () => { picked = false; setHead(i.value); }));
  document.querySelectorAll('[name=head-cv]').forEach(i => i.addEventListener('change', () => setCv(i.value, true)));

  setHead('first', false);
  setCv('first', false);
  svg.style.visibility = 'hidden';
  document.fonts.load('570 20px Commissioner').catch(() => {}).then(() => {
    svg.style.visibility = '';
    settle('slow');
    let last = '';
    new ResizeObserver(() => {
      const size = h1.clientWidth + ' ' + getComputedStyle(h1).fontSize;   // the type also scales with height
      if (size === last) return;
      if (last) settle(false);
      last = size;
    }).observe(h1);
  });

  /* ---------- the film: the hero button scrolls to it and starts it ---------- */
  document.getElementById('watch').addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const v = document.getElementById('filmv');
    v.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    v.play().catch(() => {});   // the player's own controls remain if this is refused
    v.focus({ preventScroll: true });
  });

  /* ---------- Photo Sorter: the drawing is the cover, and the film starts only when asked ---------- */
  const dog = document.getElementById('dogv'), cover = dog && dog.parentElement, dogPlay = cover && cover.querySelector('button');
  if (cover) cover.addEventListener('click', () => {   // anywhere on the drawing, or the button
    if (!dog.hidden) return;
    dog.hidden = false;
    dogPlay.hidden = true;
    dog.play().catch(() => {});   // the player's own controls remain if this is refused
    dog.focus({ preventScroll: true });
  });

  /* two films with sound: starting one pauses the other */
  const films = [document.getElementById('filmv'), dog].filter(Boolean);
  films.forEach(v => v.addEventListener('play', () => films.forEach(o => o !== v && o.pause())));

  /* ---------- silent loops: play in view, always pausable ---------- */
  document.querySelectorAll('.loop').forEach(box => {
    const v = box.querySelector('video');
    const name = v.getAttribute('aria-label').split(':')[0];
    const b = document.createElement('button');
    b.type = 'button';
    let wanted = !still.matches, visible = false;
    v.controls = false;
    box.append(b);
    const sync = () => {
      wanted && visible ? v.play().catch(() => {}) : v.pause();
      b.textContent = wanted ? 'Pause' : 'Play';
      b.setAttribute('aria-label', `${b.textContent} ${name}`);
    };
    b.addEventListener('click', () => { wanted = !wanted; sync(); });
    still.addEventListener('change', () => { if (still.matches) { wanted = false; sync(); } });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: .35 }).observe(box);
    sync();
  });
})();
