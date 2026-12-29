/* © 2026 Andrei Dorofte. All rights reserved. */
// Fine threads run from a word to the words it attends to, then down the page. Many go in, one comes out and underlines the last link.
// Without this file the page is complete, just still.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = id => document.getElementById(id);
  // the threads, and the one that gets through
  let ink, fun = false;
  const STRANDS = ['#3dbb7d', '#ffb0c8', '#ff6c3f', '#ffc917', '#8fd6f5'];      // only in fun mode, one for each agent
  const inks = () => { const s = getComputedStyle(root); ink = [s.getPropertyValue('--thread').trim(), s.getPropertyValue('--one').trim()]; };
  inks();

  /* ---------- the sentence: one tab stop, arrow keys move between words ---------- */
  const ATTENDS = {
    The: 'models .7 attention .3', models: 'attention .6 have .25 The .15', have: 'models .55 attention .45', attention: 'covered .5 models .35 what .15',
    covered: 'attention .7 models .3', I: 'what .45 work .3 prove .25', work: 'what .5 out .3 I .2', out: 'what .6 work .4',
    what: 'build .34 work .24 prove .18 I .14 out .1', to: 'what .6 build .4', build: 'what .6 prove .4', run: 'agents .6 what .25 I .15',
    the: 'agents .6 what .4', agents: 'run .4 build2 .35 what .25', that: 'agents .6 build2 .4', build2: 'what .55 it .25 agents .2',
    it: 'what .75 build .25', and: 'prove .6 what .4', prove: 'works .45 it2 .3 what .25', it2: 'what .6 build .4', works: 'prove .5 what .35 it2 .15'
  };
  const h1 = $('sentence'), text = h1.textContent.trim(), seen = {}, words = {};
  const keys = text.split(' ').map(t => { const k = t.replace(/[.,]/g, ''); seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? k + seen[k] : k; });
  h1.textContent = '';
  h1.setAttribute('aria-label', text);
  const group = document.createElement('span');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Words in the sentence. Use the arrow keys to see what each one attends to.');
  text.split(' ').forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'w'; b.textContent = t; b.tabIndex = -1; b.dataset.k = keys[i];
    words[keys[i]] = b;
    group.append(b, ' ');
  });
  h1.append(group);
  let current = 'what';
  const row = k => ATTENDS[k].split(' ').reduce((a, v, i, all) => (i % 2 ? a : [...a, [v, +all[i + 1]]]), []);
  // In fun mode the words a word attends to turn bold. Letter spacing takes up the difference, so nothing moves.
  const probe = document.createElement('span'), cache = new Map();
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0';
  probe.setAttribute('aria-hidden', 'true');
  h1.append(probe);
  const em = (t, w) => {
    if (!cache.has(t + w)) { probe.style.fontWeight = w; probe.textContent = t; cache.set(t + w, probe.getBoundingClientRect().width / parseFloat(getComputedStyle(h1).fontSize)); probe.textContent = ''; }
    return cache.get(t + w);
  };
  function weigh(b, w) {
    b.style.fontWeight = fun ? w : '';
    b.style.letterSpacing = fun ? (-.014 + (em(b.textContent, 570) - em(b.textContent, w)) / b.textContent.length).toFixed(4) + 'em' : '';
  }
  function pick(k) {
    current = k;
    const r = Object.fromEntries(row(k)), max = row(k)[0][1];
    for (const id in words) {
      words[id].setAttribute('aria-pressed', id === k);
      words[id].tabIndex = id === k ? 0 : -1;
      weigh(words[id], id === k ? 760 : r[id] ? Math.round(560 + 290 * r[id] / max) : 330);
      words[id].style.setProperty('--c', id === k ? 'var(--word)' : r[id] ? 'var(--ink)' : 'var(--quiet)');
    }
    aim();
    wake();
  }
  group.addEventListener('pointerover', e => { const b = e.target.closest('.w'); if (b && e.pointerType === 'mouse' && b.dataset.k !== current) pick(b.dataset.k); });
  group.addEventListener('click', e => { const b = e.target.closest('.w'); if (b) pick(b.dataset.k); });
  group.addEventListener('keydown', e => {
    const i = keys.indexOf(current), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: keys.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const k = keys[(to + keys.length) % keys.length];
    pick(k); words[k].focus();
  });

  /* ---------- the canvas is two screens tall and moves with the page, so threads never lag behind the words ---------- */
  const cv = $('threads'), cx = cv.getContext('2d');
  let W = 0, H = 0, vh = 0, dpr = 1, top = 0;
  const box = el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };

  /* ---------- in the sentence: five bundles, each a twisted sheet of threads between two words ---------- */
  const SLOTS = 5, PER = 34;
  const bundles = Array.from({ length: SLOTS }, () => ({ now: null, to: null }));
  function aim() {
    const s = box(words[current]), r = row(current);
    bundles.forEach((b, i) => {
      const [k, w] = r[i] || [null, 0];
      if (!k) { b.to = b.now ? { ...b.now, w: 0 } : null; return; }
      const t = box(words[k]), up = t.y < s.y - s.h * .5, same = Math.abs(t.y - s.y) < s.h * .5;
      const base = .82, cap = .2;                         // where a word's feet and head are inside its box
      b.to = {
        ax: s.x + s.w / 2, ay: s.y + s.h * (up ? cap : base), aw: s.w * .46,
        bx: t.x + t.w / 2, by: t.y + t.h * (same || up ? base : cap), bw: t.w * .46,
        ca: up ? -1 : 1, cb: same || up ? 1 : -1,
        d: same ? s.h * .46 : Math.max(s.h * .4, Math.abs(t.y - s.y) * .5),
        w
      };
      if (!b.now) b.now = { ...b.to, bx: b.to.ax, by: b.to.ay, bw: 0, w: 0 };
    });
  }

  /* ---------- the CV: the chosen head highlights what it weighs, and says so in words ---------- */
  function read(h, say) {
    const list = $('cv').querySelector('.jobs'), attr = { first: 'a', product: 'p', agents: 'g' }[h], most = [];
    list.dataset.head = h;
    list.querySelectorAll('mark').forEach(m => {
      const w = m.dataset[attr] || 0;
      m.style.setProperty('--w', w);
      if (+w === 1) most.push(m.textContent);
    });
    if (say) $('cvread').textContent = 'Weighs most: ' + most.join('; ') + '.';
  }
  document.querySelectorAll('[name=head]').forEach(i => {
    if (i.checked) read(i.value);
    i.addEventListener('change', () => read(i.value, true));
  });

  /* ---------- down the page: one ribbon of threads ---------- */
  let N = 64, fat = 7, P = [], tips = [], idx = {}, total = 0;
  const hash = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  function route() {
    const wide = W > 820;
    N = fun ? 15 : wide ? 92 : 52;
    fat = wide ? Math.max(5, Math.min(9, W * .0052)) : 4.5;
    const g = parseFloat(getComputedStyle(document.querySelector('.hero')).paddingLeft);
    const last = box(words.works), f1 = box(document.querySelector('#collections-chat .film')), f2 = box(document.querySelector('#photo-sorter .film'));
    const work = box($('evals')), note1 = box(document.querySelector('#collections-chat .note')), note2 = box(document.querySelector('#photo-sorter .note')), f3 = box(document.querySelector('#serious .film')), note3 = box(document.querySelector('#serious .note')), ships = box($('agents'));
    const br = box($('s-brief')), cv = box($('cv')), brains = box($('brains')), b = box($('s-build')), j = box($('s-judge')), k = box($('s-break')), s = box($('s-ship')), end = box($('last'));
    const top0 = work.y + parseFloat(getComputedStyle($('evals')).paddingTop), h2s = box(document.querySelector('.ships h2'));
    const lane = wide ? W - g * .5 : W + 14, body = wide ? Math.min(W * .1, 150) : 44;
    const sx = wide ? W * .69 : W * .745;                 // where the strands hang
    const from = last.x + last.w * .45, foot = last.y + last.h * .8;
    // x, y, half the width of the ribbon, twist
    const R = [[from, foot, last.w * .42, 0], [from + (wide ? 16 : 4), foot + (wide ? 96 : 70), last.w * .36, .5]];
    if (wide) R.push(
      [from < W * .6 ? W * .52 : W * .7, foot + (f1.y - foot) * .6, body * (from < W * .6 ? .9 : .6), 1.8],
      [W * .8, f1.y - 30, body, 2.9],
      [W * .87, f1.y + f1.h * .45, body * .8, 4],
      [W * .82, f1.y + f1.h + 60, body, 5.2],
      [W * .79, note1.y + note1.h + 40, body * 1.1, 6.6],
      [W * .84, top0 - 40, body * .7, 7.7],
      [W * .83, work.y + work.h - 60, body * .6, 9.1],
      [W * .54, work.y + work.h + (f2.y - work.y - work.h) * .42, body * 1.2, 11.06],
      [g + W * .15, f2.y + 10, body, 12.46],
      [g + W * .1, f2.y + f2.h * .6, body, 13.86],
      [g * .7 + W * .02, f2.y + f2.h + 40, body * .7, 14.06],
      [g * .7 + W * .02, note2.y + note2.h + 56, body * .55, 14.4],
      [W * .4, note2.y + note2.h + (f3.y - note2.y - note2.h) * .66, body * .95, 16],
      [W * .8, f3.y - 24, body * .85, 17.3],
      [W * .875, f3.y + f3.h * .5, body * .8, 18.5],
      [W * .82, f3.y + f3.h + 70, body, 19.9],
      [W * .76, note3.y + note3.h + 30, body * 1.1, 21.2],
      [sx + 40, h2s.y + 10, body * .9, 22.5],
      [sx + 6, br.y - 10, body * 1.05, 23.6]);
    else R.push(
      [W * .66, foot + (f1.y - foot) * .55, body, 1.9],
      [W * .74, f1.y + 20, body, 3],
      [W * 1.04, f1.y + f1.h, body * .7, 4.2],
      [W + 58, note1.y + note1.h * .3, body * .4, 5],
      [W + 52, note1.y + note1.h * .85, body * .5, 5.8],
      [W * .74, note1.y + note1.h + 74, body * .9, 6.8],
      [W * .66, (note1.y + note1.h + top0) / 2 + 6, body, 7.3],
      [W * 1.12, top0 - 30, body * .7, 8.4],
      [W + 70, top0 + 100, body * .4, 9],
      [W + 60, work.y + work.h - 60, body * .4, 12],
      [W * .7, work.y + work.h + 60, body, 13.6],
      [W * .3, work.y + work.h + (f2.y - work.y - work.h) * .62, body, 14.8],
      [W * .34, f2.y + 40, body, 16],
      [W * 1.02, f2.y + f2.h, body * .7, 17.6],
      [W + 54, f2.y + f2.h + 120, body * .4, 18.4],
      [W * .66, note2.y + note2.h + (f3.y - note2.y - note2.h) * .55, body * .95, 19.6],
      [W * .52, f3.y + 30, body, 20.6],
      [W * 1.04, f3.y + f3.h, body * .7, 21.7],
      [W + 60, note3.y + note3.h * .4, body * .4, 22.2],
      [W + 50, note3.y + note3.h * .9, body * .4, 22.6],
      [W * .76, note3.y + note3.h + (h2s.y - note3.y - note3.h) * .5, body * .9, 23.1],
      [W * 1.03, h2s.y - 24, body * .5, 23.6],
      [W + 34, h2s.y + h2s.h * .8, body * .4, 23.8],
      [W + 34, br.y - 130, body * .4, 24]);
    const S = R.length, o = Math.PI;
    R.push(
      [sx, b.y - (wide ? 90 : 60), body * .4, 21.2 + o],
      [sx, b.y + b.h * .5, body, 21.4 + o],
      [sx, j.y - 40, body, 21.6 + o],
      [sx, j.y + 40, body * .2, 21.9 + o],
      [sx, k.y - 50, body * .34, 23.6 + o],
      [sx, k.y + 90, body * .26, 24.8 + o],
      [sx, s.y - 30, body * .12, 25.6 + o],
      [sx, s.y + 60, 3, 26]);
    const Z = R.length - 1, ey0 = end.y + end.h - 4;
    const low = brains.y + brains.h;
    if (wide) R.push([W * .74, s.y + (cv.y - s.y) + 60, 0, 26], [W - g * .5, cv.y + 330, 0, 26], [W - g * .42, cv.y + cv.h - 60, 0, 26], [W * .84, brains.y + 260, 0, 26], [W * .8, low - 160, 0, 26], [W * .84, low + (end.y - low) * .5, 0, 26], [W * .8, ey0 - 190, 0, 26], [W * .66, ey0 - 26, 0, 26]);
    else R.push([W - 13, cv.y, 0, 26], [W - 10, cv.y + cv.h, 0, 26], [W - 10, low, 0, 26], [W - 11, ey0 - 170, 0, 26]);
    const ex = end.x + end.w, ey = end.y + end.h - 4;
    if (wide) R.push([ex + W * .12, ey - 3, 0, 26], [ex + 90, ey, 0, 26]);
    R.push([ex, ey, 0, 26], [end.x, ey, 0, 26]);
    const bend = wide ? -1 : R.length - 3;               // on a phone: from the lane at the edge, round into the underline

    // join the points, then relax the line so that it hangs like thread
    const raw = [];
    for (let i = 0; i < R.length - 1; i++) {
      const p = R[i], q = R[i + 1], n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 9));
      for (let m = 0; m < n; m++) {
        const t = m / n, u = 1 - t, c = 3 * u * u * t, d = 3 * u * t * t;
        const at = i === bend ? [p[0] * (u * u * u + c) + q[0] * t * t * t + (q[0] + (p[0] - q[0]) * .62) * d, p[1] * u * u * u + (p[1] + (q[1] - p[1]) * .62) * c + q[1] * (d + t * t * t)] : [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        raw.push({ x: at[0], y: at[1], w: p[2] + (q[2] - p[2]) * t, a: p[3] + (q[3] - p[3]) * t, seg: i });
      }
    }
    raw.push({ x: end.x, y: ey, w: 0, a: 26, seg: R.length });
    const relax = (list, k, times, held) => {
      let v = list.map(p => p[k]);
      for (let n = 0; n < times; n++) v = v.map((x, i) => held(i) ? x : (v[i - 1] + 2 * x + v[i + 1]) / 4);
      list.forEach((p, i) => { p[k] = v[i]; });
    };
    const n0 = raw.length, ends = i => i < 1 || i > n0 - 2 || raw[i].seg >= R.length - (wide ? 2 : 3);
    for (const k of ['x', 'y']) relax(raw, k, wide ? 420 : 170, ends);
    for (const k of ['w', 'a']) relax(raw, k, 60, i => !i || i > n0 - 2);
    P = raw; total = P.length;
    P.forEach((p, i) => {
      const a = P[Math.max(0, i - 2)], c = P[Math.min(total - 1, i + 2)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1;
      p.nx = -(c.y - a.y) / l; p.ny = (c.x - a.x) / l;
    });
    // it leaves the word straight down, thread by thread, then turns
    for (let i = 0; i < 18; i++) { const t = i / 18, m = t * t * (3 - 2 * t), x = -1 + (P[i].nx + 1) * m, y = P[i].ny * m, l = Math.hypot(x, y) || 1; P[i].nx = x / l; P[i].ny = y / l; }
    // a tight bend can't carry a wide ribbon
    P.forEach((p, i) => {
      const a = P[Math.max(0, i - 6)], c = P[Math.min(total - 1, i + 6)];
      const turn = Math.abs(Math.asin(Math.max(-1, Math.min(1, a.nx * c.ny - a.ny * c.nx)))), len = Math.hypot(c.x - a.x, c.y - a.y);
      if (turn > .02) p.w = Math.min(p.w, len / turn * .62);
    });
    relax(P, 'w', 40, i => i < 2 || i > total - 2);
    const lo = P.findIndex(p => p.seg >= S - 1), hi = P.findIndex(p => p.seg >= Z);
    const find = y => { let best = lo; for (let i = lo; i < hi + 20; i++) if (P[i].y <= y) best = i; return best; };
    idx = { split: find(b.y - (wide ? 70 : 50)), open: find(b.y + (wide ? 120 : 90)), hold: find(j.y - (wide ? 170 : 130)), judge: find(j.y + 26), breaks: find(k.y - 30), one: find(s.y - 20) };
    P.forEach((p, i) => {
      const smooth = (e0, e1) => { const t = Math.max(0, Math.min(1, (i - e0) / (e1 - e0))); return t * t * t * (t * (t * 6 - 15) + 10); };
      p.five = smooth(idx.split, idx.open) * (1 - smooth(idx.hold, idx.judge));
    });
    const fan = wide ? Math.min(W * .072, 118) : W * .088;
    tips = Array.from({ length: N }, (_, i) => {
      const g5 = Math.floor(i / N * 5), inG = (i / N * 5 - g5) * 2 - 1, kept = g5 === 2;
      const graft = !kept && hash(i + 3) > .8;
      return {
        u: (i + .5) / N * 2 - 1, g: g5 - 2, l: inG, fan,
        // cut at the judge, unless this one was borrowed; the rest go while others try to break it
        end: kept || graft ? Math.round(idx.breaks - 6 + hash(i) * (idx.one - idx.breaks)) : Math.round(idx.hold + (idx.judge - idx.hold) * (.1 + hash(i) * .42)),
        late: hash(i + 40) * 26
      };
    });
  }

  /* ---------- your pointer leaves a wake: small stirs that spread, ring and fade ---------- */
  const stirs = [], hand = { x: 0, y: 0, on: false };
  let clock = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    const x = e.pageX, y = e.pageY, dx = x - hand.x, dy = y - hand.y, l = Math.hypot(dx, dy);
    if (!hand.on) { hand.on = true; hand.x = x; hand.y = y; return; }
    if (l < 7) return;
    const f = Math.min(30, 5 + l * .5) / l;
    stirs.push({ x, y, vx: dx * f, vy: dy * f, t: clock });
    if (stirs.length > 14) stirs.shift();
    hand.x = x; hand.y = y;
    wake();
  }, { passive: true });
  let live = [];
  const push = (x, y, u) => {
    let ox = 0, oy = 0;
    for (const s of live) {
      const dx = x - s.x, dy = y - s.y, d = dx * dx + dy * dy;
      if (d > s.r2 * 5) continue;
      const f = Math.exp(-d / s.r2) * s.k * Math.cos(s.a * 6.5 - (u + 1) * .55);
      ox += s.vx * f; oy += s.vy * f;
    }
    return [x + ox, y + oy];
  };

  /* ---------- draw ---------- */
  let shown = 0, before = 0, sway = 0, swayV = 0, lastY = scrollY, frame = 0, start = 0, quiet = 0;
  const ease = t => 1 - Math.pow(1 - t, 3);
  function line(pts, first) {
    cx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) cx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    const e = pts[pts.length - 1]; cx.lineTo(e[0], e[1]);
  }
  // Every thread turns with the ribbon, so part of it is near you and part of it is behind. Near is darker.
  const LEVELS = 14, SPLIT = 2, DEPTHS = Array.from({ length: LEVELS }, (_, i) => .13 + .67 * Math.pow(i / (LEVELS - 1), 1.35)), WIDTHS = DEPTHS.map(d => .56 + d * .5);
  let sheets = [];
  const clean = () => { sheets = (fun ? [0, 1] : DEPTHS).map(() => Array.from({ length: fun ? N : SPLIT }, () => new Path2D())); };
  function thread(i, a, z, breath, only) {
    const t = tips[i], stop = Math.min(z, only ? total : t.end, Math.floor(shown - (only ? 0 : t.late)));
    const u = t.u, bow = 1 - u * u, loose = .35 + hash(i + 9) * .65;
    let x0, y0, x1, y1, had = -1, n = 0;
    for (let j = a; j <= stop; j = j === stop ? j + 1 : Math.min(stop, j + 2)) {
      const p = P[j], turn = p.a + breath, c = Math.cos(turn), s = Math.sin(turn), easy = Math.min(1, j / 34);
      // two slow waves run down the ribbon, a little later in each thread
      const wave = p.w * easy * (.085 * Math.sin(j * .052 - clock * .85 + u * 1.9) + .06 * Math.sin(j * .023 + clock * .5 + u * 3.4));
      const flat = u * p.w * c + bow * p.w * .34 * s + wave;
      const spin = turn * 2.2 + j * .045 + t.g * 1.9;
      const five = t.g * t.fan + t.l * p.w * .13 * Math.cos(spin);
      const near = only ? 0 : Math.max(0, 1 - (t.end - j) / 16), curl = j > idx.judge ? near * near * 30 * Math.sign(u - .02) * (.4 + hash(i)) : 0;
      const o = (flat + curl) * (1 - p.five) + five * p.five * (p.nx < 0 ? 1 : -1);
      const [x, y] = push(p.x + p.nx * o, p.y + p.ny * o - top + sway * loose * easy * Math.min(1, p.w / 46), u);
      if (n) {
        const mx = (x1 + x) / 2, my = (y1 + y) / 2;
        const deep = (u * s - bow * .34 * c) * (1 - p.five) + t.l * Math.sin(spin) * .8 * p.five;
        const b = only ? 0 : fun ? +(deep > 0) : Math.max(0, Math.min(LEVELS - 1, Math.floor((deep + 1) * .5 * LEVELS))), q = only || sheets[b][fun ? i : i % SPLIT];
        if (n === 1) { q.moveTo(x1, y1); q.lineTo(mx, my); had = b; }
        else { if (b !== had) q.moveTo(x0, y0); q.quadraticCurveTo(x1, y1, mx, my); had = b; }
        x0 = mx; y0 = my;
        if (j === stop) q.lineTo(x, y);
      }
      x1 = x; y1 = y; n++;
    }
  }
  function paint(from, to) {
    if (fun) { cx.globalAlpha = 1; cx.lineWidth = fat; sheets[from ? 1 : 0].forEach((q, i) => { cx.strokeStyle = STRANDS[tips[i].g + 2]; cx.stroke(q); }); return; }
    cx.strokeStyle = ink[0];
    for (let b = from; b < to; b++) { cx.globalAlpha = DEPTHS[b]; cx.lineWidth = WIDTHS[b]; for (const q of sheets[b]) cx.stroke(q); }
  }
  // how far down the thread the reader has come
  function reach() {
    if (scrollY + vh > root.scrollHeight - 60) return total + 40;
    let far = 0;
    for (let j = 0; j < total; j++) if (P[j].y < scrollY + vh * .93) far = j;
    return far;
  }
  function draw(now) {
    const dt = Math.min(.033, (now - before) / 1000 || .016); before = now; clock += dt;
    if (!start) start = now;
    const age = (now - start) / 1000, rest = still.matches;
    // keep the canvas around the part of the page you are looking at
    const want = Math.max(0, Math.min(root.scrollHeight - H, scrollY - (H - vh) / 2));
    if (Math.abs(want - top) > (H - vh) * .3 || top > root.scrollHeight - H) { top = Math.max(0, Math.round(want)); cv.style.transform = `translateY(${top}px)`; }
    // scrolling drags the threads a little, and they settle
    const moved = Math.max(-90, Math.min(90, scrollY - lastY)); lastY = scrollY;
    if (!rest) { swayV += moved * 3.4 - sway * 70 * dt - swayV * 9 * dt; sway = Math.max(-34, Math.min(34, sway + swayV * dt)); } else sway = 0;
    for (let i = stirs.length - 1; i >= 0; i--) if (clock - stirs[i].t > 1.9) stirs.splice(i, 1);
    live = rest ? [] : stirs.map(s => { const a = clock - s.t, r = 74 + a * 80; return { x: s.x, y: s.y - top, vx: s.vx, vy: s.vy, a, r2: r * r, k: (1 - Math.exp(-a * 16)) * Math.exp(-a * 2.5) * .62 }; });
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    cx.lineCap = fun ? 'round' : 'butt'; cx.lineJoin = 'round';
    const breath = rest ? 0 : Math.sin(clock * .23) * .5;

    // the sentence
    let moving = Math.abs(sway) > .3 || stirs.length > 0;
    const grow = rest ? 1 : ease(Math.min(1, Math.max(0, (age - .25) / 1.5)));
    const bunch = (set, many, alpha, spread, g0) => {
      let best = null;
      set.forEach((b, n) => {
        if (!b.to) return;
        const f = rest ? 1 : 1 - Math.exp(-dt * 7.5);
        for (const k in b.to) { b.now[k] += (b.to[k] - b.now[k]) * f; if (k !== 'w' && Math.abs(b.to[k] - b.now[k]) > .4) moving = true; }
        const q = b.now, m = Math.round(many * Math.min(1, q.w * spread));
        if (q.w < .02) return;
        if (!best || b.to.w > best.w) best = { ...q, w: b.to.w };
        if (fun) { cx.beginPath(); sheet(q, 0, g0, breath); cx.strokeStyle = ink[1]; cx.globalAlpha = 1; cx.lineWidth = Math.max(2.5, q.w * type * 1.15); cx.stroke(); return; }
        cx.strokeStyle = ink[0]; cx.globalAlpha = alpha; cx.lineWidth = .75;
        for (let k = 0; k < 3; k++) {
          cx.beginPath();
          for (let i = k; i < m; i += 3) sheet(q, m > 1 ? i / (m - 1) * 2 - 1 : 0, g0, breath + n);
          cx.stroke();
        }
      });
      if (best && !fun) { cx.beginPath(); sheet(best, .12, g0, breath); cx.strokeStyle = ink[1]; cx.globalAlpha = 1; cx.lineWidth = 1.9; cx.stroke(); }
    };
    if (top < bundleBottom) bunch(bundles, PER, .5, 2.6, grow);
    // the ribbon grows as you go down the page
    let a = total, z = 0;
    for (let j = 0; j < total; j++) { const y = P[j].y - top; if (y > -160 && y < H + 160) { if (j < a) a = j; if (j > z) z = j; } }
    const goal = reach();
    if (rest) shown = total + 40;
    else if (age > .9) { const gap = goal + 26 - shown; if (gap > 0) { shown += Math.min(gap, Math.max(1.5, gap * dt * 3.2)); moving = moving || gap > 2; } }
    if (z > a) {
      a = Math.max(0, a - 1) & ~1; z = Math.min(total - 1, z + 1);
      clean();
      for (let i = 0; i < N; i++) if (i !== one) thread(i, a, z, breath);
      paint(0, LEVELS - 3);
      const lead = new Path2D();
      thread(one, a, z, breath, lead);
      cx.strokeStyle = ink[1]; cx.globalAlpha = 1; cx.lineWidth = fun ? fat : 1.9; cx.stroke(lead);
      paint(LEVELS - 3, LEVELS);                                            // the nearest threads pass in front of it
    }
    cx.globalAlpha = 1;
    return moving || grow < 1;
  }
  let one = 0, bundleBottom = 0, type = 100;
  function sheet(q, u, grow, turn) {
    // the far end is crossed over, which gives the pinch in the middle
    const ax = q.ax + u * q.aw, bx = q.bx - u * q.bw * Math.cos(turn * .5), ay = q.ay - top, by = q.by - top;
    const c1x = ax, c1y = ay + q.ca * q.d * (1 + u * .1), c2x = bx, c2y = by + q.cb * q.d * (1 - u * .1);
    const pts = [], n = 22, m = Math.max(2, Math.round(n * grow));
    for (let i = 0; i <= m; i++) {
      const t = Math.min(1, i / n), k = 1 - t, e = k * k * k, f = 3 * k * k * t, g = 3 * k * t * t, h = t * t * t;
      const [x, y] = push(e * ax + f * c1x + g * c2x + h * bx, e * ay + f * c1y + g * c2y + h * by, u);
      pts.push(i === 0 || i === n ? [e * ax + f * c1x + g * c2x + h * bx, e * ay + f * c1y + g * c2y + h * by] : [x, y]);
    }
    line(pts);
  }

  let sharp = 2, slow = 0, then = 0;
  function loop(now) {
    frame = 0;
    const gap = now - then; then = now;
    if (quiet < 20 && gap < 250) slow = gap > 32 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 18 && dpr > 1) { sharp = Math.max(1, dpr - .5); slow = 0; paper(); }
    const busy = draw(now);
    quiet = busy ? 0 : quiet + 1;
    if (still.matches || document.hidden) return;
    frame = requestAnimationFrame(loop);
  }
  function wake() { quiet = 0; if (!frame && W) frame = requestAnimationFrame(loop); }
  function paper() { dpr = Math.min(sharp, devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function size() {
    vh = innerHeight; W = root.clientWidth; H = Math.min(root.scrollHeight, Math.round(vh * 1.9));
    paper();
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    top = -1e6;
    bundles.forEach(b => { b.now = b.now && null; });
    route(); one = Math.floor(N / 2);
    type = parseFloat(getComputedStyle(h1).fontSize);
    bundleBottom = box(h1).y + box(h1).h + 200;
    aim();
    if (start) bundles.forEach(b => { if (b.to) b.now = { ...b.to }; });
    wake();
  }
  /* ---------- dark or light, remembered for the next visit ---------- */
  const mode = $('mode'), bar = document.querySelector('meta[name=theme-color]');
  let night = root.classList.contains('dark');
  function dress() {
    root.classList.toggle('dark', night && !fun); root.classList.toggle('fun', fun);
    mode.textContent = night && !fun ? 'Light mode' : 'Dark mode';
    bar.content = fun ? '#ffc917' : night ? '#100b1d' : '#f4f4f9';
    inks();
  }
  // fun mode has its own type and spacing, so everything is measured again, and what you were looking at stays where it was
  function change(to, keep) {
    const y = keep.getBoundingClientRect().top;
    fun = to; root.classList.add('swap'); dress(); cache.clear(); pick(current);
    scrollBy({ top: keep.getBoundingClientRect().top - y, behavior: 'instant' });
    size(); lastY = scrollY; shown = Math.max(0, reach() + 26); draw(performance.now());
    requestAnimationFrame(() => root.classList.remove('swap'));
  }
  mode.addEventListener('click', () => {
    night = fun || !night;
    try { localStorage.setItem('mode', night ? 'dark' : 'light'); } catch (e) { /* private windows may refuse, and it still works for this visit */ }
    if (fun) change(false, mode); else dress();
    wake();
    if (still.matches && !frame) frame = requestAnimationFrame(loop);
  });
  dress();

  /* ---------- pet the dog ---------- */
  const lily = document.querySelector('img.lily'), pet = document.createElement('button');
  pet.type = 'button'; pet.className = 'lily'; pet.setAttribute('aria-label', 'Pet Lily');
  lily.before(pet); lily.classList.remove('lily'); lily.alt = ''; pet.append(lily);
  const flip = () => {
    const r = pet.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    if (still.matches || !document.startViewTransition) { change(!fun, pet); return; }
    const t = document.startViewTransition(() => change(!fun, pet));
    t.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    hop();
  };
  pet.addEventListener('click', flip);
  // lily.js says when she is being rubbed fast for a long time; ordinary petting never changes the page
  pet.addEventListener('wild', () => { if (!fun) flip(); });
  const hop = () => pet.querySelectorAll('img,canvas').forEach(l => l.animate({ transform: ['none', 'translateY(-7%) rotate(3deg)', 'none', 'translateY(-3%) rotate(-2deg)', 'none'] }, { duration: 700, easing: 'ease-out' }));

  /* ---------- the eyes at the top know where Lily is ---------- */
  const hint = $('hint'), eyes = hint.querySelector('svg');
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || fun || still.matches || scrollY > vh) return;
    const r = eyes.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 40);
    eyes.style.setProperty('--ex', (dx / l * 2.8 * k).toFixed(2) + 'px'); eyes.style.setProperty('--ey', (dy / l * 4.4 * k).toFixed(2) + 'px');
  }, { passive: true });
  hint.addEventListener('click', () => {
    pet.scrollIntoView({ block: 'center', behavior: still.matches ? 'instant' : 'smooth' });
    pet.focus({ preventScroll: true });
    if (still.matches) return;
    // hop once Lily is on the screen
    new IntersectionObserver((all, eye) => { if (all[0].isIntersecting) { eye.disconnect(); setTimeout(hop, 350); } }, { threshold: 1 }).observe(pet);
  });
  document.addEventListener('visibilitychange', () => { before = performance.now(); wake(); });
  addEventListener('scroll', wake, { passive: true });
  pick('what');
  document.fonts.load('300 40px Commissioner').catch(() => {}).then(() => {
    let last = '';
    new ResizeObserver(() => { const s = root.clientWidth + ' ' + document.body.offsetHeight; if (s !== last) { last = s; size(); } }).observe(document.body);
  });

  /* ---------- films: a clean picture and one button, then the browser's own controls ---------- */
  const films = [...document.querySelectorAll('.film')].map(f => {
    const v = f.querySelector('video'), b = document.createElement('button');
    b.type = 'button'; b.className = 'play'; b.setAttribute('aria-label', 'Play the film: ' + v.getAttribute('aria-label'));
    v.controls = false;
    const go = () => { v.controls = true; b.hidden = true; v.play().catch(() => {}); v.focus({ preventScroll: true }); };
    b.addEventListener('click', go);
    v.addEventListener('click', e => { if (!v.controls) { e.preventDefault(); go(); } });
    v.addEventListener('play', () => films.forEach(o => o !== v && o.pause()));
    v.addEventListener('ended', () => { v.controls = false; b.hidden = false; v.load(); });
    v.after(b);
    return v;
  });

  /* ---------- the two small films play quietly while you can see them; a click stops or starts one ---------- */
  const small = [...document.querySelectorAll('.pair video')], held = new Set();
  small.forEach(v => {
    v.controls = false; v.tabIndex = 0; v.setAttribute('role', 'button');
    const turn = () => { if (v.paused) { held.delete(v); v.play().catch(() => {}); } else { held.add(v); v.pause(); } };
    v.addEventListener('click', turn);
    v.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); turn(); } });
  });
  const eye = new IntersectionObserver(all => all.forEach(({ target: v, isIntersecting: seen }) => {
    if (!seen) v.pause(); else if (!still.matches && !held.has(v)) v.play().catch(() => {});
  }), { threshold: .5 });
  small.forEach(v => eye.observe(v));
})();
