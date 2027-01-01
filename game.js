/* © 2027 Andrei Dorofte. All rights reserved. */
/* Lily's mandarins: slide her under them, and see how many she can carry on her head. Loaded only when someone presses play. */
const CSS = `
.game{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:var(--game-bg);color:var(--game-ink);overflow:hidden;overscroll-behavior:none;--game-bg:#f4f4f9;--game-ink:#1a1230;--game-soft:#5d5870}
.dark .game{--game-bg:#100b1d;--game-ink:#f1eefb;--game-soft:#a8a2bd}
.game::backdrop{background:none}
.game canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:ew-resize}
.game .count{position:absolute;left:0;right:0;top:max(20px,env(safe-area-inset-top));text-align:center;font-size:clamp(3.5rem,11vw,7rem);font-weight:300;line-height:1;font-variant-numeric:tabular-nums;pointer-events:none}
.game .left{position:absolute;left:clamp(20px,4vw,56px);top:max(28px,env(safe-area-inset-top));display:flex;gap:7px;pointer-events:none}
.game .left i{width:22px;height:20px;background:#ff5a26;-webkit-mask:var(--heart) center/contain no-repeat;mask:var(--heart) center/contain no-repeat;transition:opacity .25s,transform .25s}
.game .left i.gone{opacity:.2;transform:scale(.8)}
.game .shut{position:absolute;right:clamp(12px,4vw,48px);top:max(14px,env(safe-area-inset-top));min-height:48px;padding:0 8px}
.game button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.3em}
.game .card{position:absolute;left:24px;right:24px;top:clamp(120px,24vh,260px);text-align:center;pointer-events:none}
.game .card p{margin:0 auto;max-width:24em;font-size:clamp(1.25rem,2.2vw,1.75rem);line-height:1.45}
.game .card .big{font-size:clamp(1.75rem,4.4vw,3rem);font-weight:350;line-height:1.2}
.game .card .soft{margin-top:.5em;color:var(--game-soft);font-size:clamp(1rem,1.4vw,1.1875rem)}
.game .card button{pointer-events:auto;margin-top:22px;min-height:52px;padding:0 30px;border-radius:26px;background:#ff5a26;color:#1d0b05;font-weight:600;font-size:1.125rem;text-decoration:none}
@media (max-height:480px){.game .card{right:48%;top:84px;text-align:left}.game .card .big{font-size:1.5rem}.game .card button{margin-top:14px}.game .count{font-size:3rem}}
.game .card[hidden]{display:none}
.game canvas:focus{outline:0}
.game button:focus-visible{outline:2px solid currentColor;outline-offset:3px}`;
const HEART = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 20'%3E%3Cpath d='M11 19C4 14 1 10 1 6a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13Z'/%3E%3C/svg%3E")`;
const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓ0123456789';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const best = { get: () => { try { return +localStorage.getItem('mandarins') || 0; } catch { return 0; } }, set: n => { try { localStorage.setItem('mandarins', n); } catch {} } };

// the page's own drawings, turned into pictures the canvas can stamp quickly
function stamp(inner, box, width) {
  const [x, y, w, h] = box, c = document.createElement('canvas'), img = new Image();
  c.width = Math.ceil(width); c.height = Math.ceil(width * h / w);
  img.onload = () => c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="${x} ${y} ${w} ${h}">${inner}</svg>`);
  return c;
}

let dialog, G;
export default function play() {
  if (!dialog) build();
  dialog.showModal();
  document.documentElement.style.overflow = 'hidden';
  G.reset(); G.show(); G.run();
  return G;
}

function build() {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  dialog = document.createElement('dialog'); dialog.className = 'game'; dialog.setAttribute('aria-label', 'Lily’s mandarins, a small game');
  dialog.style.setProperty('--heart', HEART);
  dialog.innerHTML = '<canvas tabindex="-1"></canvas><div class="left" role="img"><i></i><i></i><i></i></div><div class="count" aria-hidden="true">0</div><div class="card" role="status"></div><button type="button" class="shut">Close</button>';
  document.body.append(dialog);
  const canvas = dialog.querySelector('canvas'), pen = canvas.getContext('2d'), card = dialog.querySelector('.card'), count = dialog.querySelector('.count'), lives = dialog.querySelector('.left');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const photo = document.querySelector('button.lily img'), lap = document.querySelector('.laptop').innerHTML, art = n => document.getElementById('t-' + n).innerHTML;

  let W, H, L, D, floor, pics;  // the screen, Lily's width, a mandarin's width, where she sits
  function size() {
    W = dialog.clientWidth; H = dialog.clientHeight;
    const d = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * d; canvas.height = H * d; pen.setTransform(d, 0, 0, d, 0, 0);
    const old = L;
    L = clamp(Math.min(W * .34, H * .26), 118, 210); D = L * .235; floor = H - Math.max(46, H * .09);
    if (old !== L) pics = {
      laptop: stamp(lap, [80, 340, 410, 196], L * d * 410 / 480), fruit: stamp(art('mandarin'), [0, 0, 100, 92], D * d * 1.06),
      green: stamp(art('mandarin').replace('#f79420', '#35d873').replace('#e2760f', '#16984a').replace('#ffc46b', '#c9ffdd').replace('#d96d0c', '#0f8a41').replace('#6bb04a', '#0c3d20'), [0, 0, 100, 92], D * d * 1.06),
      neo: stamp(art('neo'), [0, 0, 480, 404], L * d),
    };
  }

  const S = G = { phase: 'ready', n: 0, misses: 0, x: 0, v: 0, to: 0, tower: [], fall: [], loose: [], hearts: [], sway: 0, swing: 0, slow: 0, zoom: 1, view: () => ({ W, H, L, D, floor }) };
  const T = S.tune = { soft: .09, push: .1, lean: .75, tip: .6, fast: .007 }; // how hard it is
  const LIFT = .74, CROWN = [45 / 480, -333 / 404]; // how high each one sits on the last; where the top of her head is, from the middle of her base
  G.reset = () => {
    size();
    Object.assign(S, { phase: 'ready', n: 0, misses: 0, x: H < 480 ? W * .74 : W / 2, v: 0, to: H < 480 ? W * .74 : W / 2, tower: [], fall: [], loose: [], hearts: [], sway: 0, swing: 0, slow: 0, zoom: 1, next: .5, last: W / 2, dropped: 0, squash: 0, time: 0 });
    tell();
  };
  function tell() {
    count.textContent = S.n;
    count.style.opacity = card.hidden ? 1 : 0;
    [...lives.children].forEach((h, i) => h.classList.toggle('gone', i < S.misses));
    lives.setAttribute('aria-label', `${3 - S.misses} of 3 hearts left`);
  }
  G.show = why => {
    card.hidden = false; tell();
    if (!why) card.innerHTML = '<p class="big">How many mandarins can Lily carry?</p><p class="soft">Slide her left and right to catch them on her head. Three misses and it’s over.</p><button type="button">Play</button>';
    else {
      const b = best.get(), record = S.n > b; if (record) best.set(S.n);
      card.innerHTML = `<p class="big">${S.n === 1 ? 'One mandarin' : S.n + ' mandarins'}${record && S.n ? ', your best yet' : ''}</p><p class="soft">${why === 'fell' ? 'And then they all came down.' : 'Three got away.'}${record || !b ? '' : ` Your best is ${b}.`}</p><button type="button">Play again</button>`;
    }
    card.querySelector('button').onclick = () => { if (S.phase !== 'ready') G.reset(); S.phase = 'play'; card.hidden = true; tell(); canvas.focus({ preventScroll: true }); };
    card.querySelector('button').focus({ preventScroll: true });
  };
  function over(why) {
    if (S.phase !== 'play') return;
    S.phase = 'over'; S.slow = 0;
    {
      const way = Math.sign(S.sway) || 1;
      spots().forEach((p, i) => S.loose.push({ ...p, green: S.tower[i].green, vx: S.v * .3 + way * (40 + i * 26) + (Math.random() - .5) * 60, vy: -60 - Math.random() * 120, spin: way * (2 + Math.random() * 5) }));
      S.tower = [];
    }
    setTimeout(() => { if (S.phase === 'over' && dialog.open) { S.to = H < 480 ? W * .74 : W / 2; G.show(why); } }, 1300);
  }

  // where every mandarin in the tower is now: each leans a little more than the one below
  function head() { const t = clamp(S.v / 6000, -.07, .07), y = CROWN[1] * L * 404 / 480 * (1 - S.squash * .06), x = CROWN[0] * L; return { x: S.x + x - y * Math.sin(t), y: floor - L * .275 + y, t }; }
  function spots() {
    const h = head(); let x = h.x, y = h.y + D * .05; const n = S.tower.length;
    return S.tower.map((m, i) => {
      const a = S.sway * (i + 1) / n + h.t;
      x += m.off + Math.sin(a) * D * LIFT * (i ? 1 : .5); y -= Math.cos(a) * D * LIFT * (i ? 1 : .56);
      return { x, y, a };
    });
  }

  function step(dt) {
    S.time += dt;
    // Lily follows the finger, quickly but not at once
    const m = CROWN[0] * L, edge = Math.min(L * .32, W * .16), wide = W / S.zoom, pad = (wide - W) / 2, goal = clamp(S.to, edge - pad, W - edge + pad) - m;
    const acc = (goal - S.x) * 190 - S.v * 25; S.v += acc * dt; S.x += S.v * dt;
    S.squash += (0 - S.squash) * Math.min(1, dt * 9);
    // the tower: a soft spring that gets softer as it grows, pushed by her moves and by every crooked catch
    const n = S.tower.length;
    if (n) {
      let lean = 0, sum = 0; S.tower.forEach(t => { sum += t.off; lean += sum; }); lean /= n * D;
      const k = 46 / (1 + n * T.soft), tall = Math.min(1, n / 14);
      S.swing += (-k * S.sway - (3.4 - tall * 1.2) * S.swing - clamp(acc / D, -220, 220) * T.push * tall + lean * k * T.lean) * dt;
      S.sway += S.swing * dt;
      if (n > 2 && Math.abs(S.sway) > T.tip && S.phase === 'play') over('fell');
    } else S.sway = S.swing = 0;
    // what is falling
    const slow = S.slow > 0 ? .45 : 1; S.slow = Math.max(0, S.slow - dt);
    if (S.phase === 'play') {
      if ((S.next -= dt * slow) <= 0) {
        const reach = Math.min(wide * .62, D * 10), e = edge - pad + 6;
        let x = S.last + (Math.random() * 2 - 1) * reach; if (x < e || x > W - e) x = S.last - (x - S.last); S.last = x = clamp(x, e, W - e);
        S.dropped++;
        S.fall.push({ x, y: top() - D, vy: (H * .3 + Math.min(S.n, 40) * H * T.fast) / S.zoom, a: 0, spin: (Math.random() - .5) * 3, green: S.dropped % 9 === 0 });
        S.next = Math.max(.82, 1.65 - S.n * .03);
      }
    }
    const sp = spots(), tip = sp.length ? sp[sp.length - 1] : (h => ({ x: h.x, y: h.y + D * .44, a: h.t }))(head());
    S.fall = S.fall.filter(f => {
      const was = f.y; f.y += f.vy * dt * slow; f.a += f.spin * dt * slow;
      if (S.phase !== 'play') { S.loose.push({ ...f, vx: 0 }); return false; }
      const line = tip.y - D * LIFT, dx = f.x - tip.x;
      if (!f.past && was <= line && f.y >= line) {
        if (Math.abs(dx) < D * .68) { caught(f, dx, tip); return false; }
        if (Math.abs(dx) < D * 1.02) { S.swing -= Math.sign(dx) * .5; S.loose.push({ ...f, vx: Math.sign(dx) * 130, vy: -90 }); miss(); return false; }
        f.past = true;
      }
      if (f.y > floor - D * .42) { S.loose.push({ ...f, y: floor - D * .42, vx: (Math.random() - .5) * 120, vy: -f.vy * .35 }); miss(); return false; }
      return true;
    });
    S.loose = S.loose.filter(f => {
      f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.spin * dt; f.age = (f.age || 0) + dt;
      if (f.y > floor - D * .42 && f.vy > 0) { f.y = floor - D * .42; f.vy *= -.42; f.vx *= .8; f.spin = f.vx / (D * .5); }
      return f.age < 2.6;
    });
    S.hearts = S.hearts.filter(h => (h.y -= 55 * dt, h.x += Math.sin(h.t * 5) * 14 * dt, (h.t += dt) < 1.3));
    // step back as the tower grows, so its top and the next mandarin stay in view
    const tall = L * 1.03 + n * D * LIFT, want = clamp((H * .56) / tall, .34, 1);
    S.zoom += (want - S.zoom) * Math.min(1, dt * 1.8);
  }
  G.step = step;
  const top = () => floor - (floor / S.zoom); // the top of the screen, in the world's measure
  function caught(f, dx, tip) {
    const neat = Math.abs(dx) < D * .17;
    S.tower.push({ off: neat ? 0 : dx * .8, green: f.green });
    if (neat) { S.tower.forEach(t => { t.off *= .86; }); S.hearts.push({ x: tip.x + D * .8, y: tip.y - D, t: 0 }); } // a neat catch straightens the tower
    S.n++; S.squash = 1; S.swing += clamp(dx / D, -1, 1) * .55;
    if (f.green) S.slow = 5;
    tell();
  }
  function miss() { S.misses++; tell(); if (S.misses >= 3) over('missed'); }

  // the falling code, for as long as time is slow
  const drops = Array.from({ length: 60 }, () => ({ y: Math.random(), v: .25 + Math.random() * .35, g: Array.from({ length: 12 }, () => GLYPHS[Math.random() * GLYPHS.length | 0]) }));
  function code(dark) {
    const a = Math.min(1, S.slow * 1.5, 5.4 - S.slow), s = Math.max(15, W / 60), cols = Math.ceil(W / s / 1.7);
    pen.font = `600 ${s}px ui-monospace, Menlo, monospace`; pen.textAlign = 'center'; pen.fillStyle = dark ? '#2ee66f' : '#0f9a4a';
    for (let i = 0; i < Math.min(cols, 60); i++) { const c = drops[i], y = ((c.y + S.time * c.v * (calm.matches ? 0 : .5)) % 1.4) * (H + 12 * s); for (let k = 0; k < 12; k++) { pen.globalAlpha = Math.max(0, a * .42 * (1 - k / 12)); pen.fillText(c.g[k], (i + .5) * s * 1.7, y - k * s * 1.1); } }
    pen.globalAlpha = 1;
  }

  const fruit = f => { pen.save(); pen.translate(f.x, f.y); pen.rotate(f.a); pen.drawImage(f.green ? pics.green : pics.fruit, -D * .53, -D * .55, D * 1.06, D * .975); pen.restore(); };
  function draw() {
    const dark = document.documentElement.classList.contains('dark');
    pen.clearRect(0, 0, W, H);
    if (S.slow > 0) code(dark);
    pen.save();
    pen.translate(W / 2, floor); pen.scale(S.zoom, S.zoom); pen.translate(-W / 2, -floor);
    // she sits on the page's orange thread, and it gives a little under her
    const out = W / S.zoom, dip = 7 + S.squash * 7 + Math.min(14, S.n * .5);
    pen.strokeStyle = '#ff5a26'; pen.lineWidth = 2 / S.zoom; pen.beginPath(); pen.moveTo(W / 2 - out, floor - dip);
    pen.bezierCurveTo(S.x - L, floor - dip * .6, S.x - L * .7, floor + 1, S.x, floor + 1); pen.bezierCurveTo(S.x + L * .7, floor + 1, S.x + L, floor - dip * .6, W / 2 + out, floor - dip); pen.stroke();
    // Lily, then her laptop in front
    const h = head(), lh = L * 404 / 480;
    pen.save(); pen.translate(S.x, floor - L * .275); pen.rotate(h.t); pen.scale(1 + S.squash * .03, 1 - S.squash * .06);
    if (photo.complete) pen.drawImage(photo, -L / 2, -lh, L, lh);
    if (S.slow > 0 || S.phase !== 'play' && S.cool) pen.drawImage(pics.neo, -L / 2, -lh - Math.max(0, S.slow - 4.6) * L, L, lh);
    pen.restore();
    pen.drawImage(pics.laptop, S.x - L / 2 + L * 80 / 480, floor - L * 196 / 480, L * 410 / 480, L * 196 / 480);
    spots().forEach((p, i) => fruit({ ...p, green: S.tower[i].green }));
    S.fall.forEach(fruit); S.loose.forEach(f => { pen.globalAlpha = Math.min(1, (2.6 - f.age) * 2); fruit(f); pen.globalAlpha = 1; });
    pen.fillStyle = '#ff6f7d';
    S.hearts.forEach(q => { const s = D * .32; pen.globalAlpha = Math.min(1, (1.3 - q.t) * 2); pen.beginPath(); pen.moveTo(q.x, q.y + s); pen.bezierCurveTo(q.x - s * 1.7, q.y - s * .1, q.x - s * .9, q.y - s * 1.2, q.x, q.y - s * .35); pen.bezierCurveTo(q.x + s * .9, q.y - s * 1.2, q.x + s * 1.7, q.y - s * .1, q.x, q.y + s); pen.fill(); });
    pen.globalAlpha = 1;
    pen.restore();
  }

  let then = 0, spare = 0;
  function frame(t) {
    if (!dialog.open) return;
    spare = Math.min(.1, spare + (t - then) / 1000); then = t;
    if (keys) S.to = clamp(S.to + keys * W * .016, 0, W);
    while (spare >= 1 / 120) { step(1 / 120); spare -= 1 / 120; }
    draw(); requestAnimationFrame(frame);
  }
  G.run = () => { then = performance.now(); spare = 0; requestAnimationFrame(frame); };

  // a mouse leads her straight there; a finger pulls her along, so it never has to cover her
  const world = x => W / 2 + (x - W / 2) / S.zoom;
  let held = null, keys = 0;
  dialog.addEventListener('pointermove', e => {
    if (S.phase !== 'play') return;
    if (e.pointerType === 'mouse') S.to = world(e.clientX);
    else if (held && held.id === e.pointerId) { S.to += (e.clientX - held.x) * 1.35 / S.zoom; const pad = (W / S.zoom - W) / 2; S.to = clamp(S.to, -pad, W + pad); held.x = e.clientX; }
  });
  dialog.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') held = { id: e.pointerId, x: e.clientX }; });
  ['pointerup', 'pointercancel'].forEach(n => dialog.addEventListener(n, e => { if (held && held.id === e.pointerId) held = null; }));
  const arrow = e => ({ ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 })[e.key];
  addEventListener('keydown', e => { if (!dialog.open) return; const k = arrow(e); if (k) { keys = k; e.preventDefault(); } });
  addEventListener('keyup', e => { if (arrow(e) === keys) keys = 0; });
  addEventListener('resize', () => { if (dialog.open) { const r = W ? S.x / W : .5; size(); S.x = S.to = r * W; S.last = clamp(S.last, 0, W); } });
  dialog.querySelector('.shut').onclick = () => dialog.close();
  dialog.addEventListener('close', () => { if (dialog.open) return; document.documentElement.style.overflow = ''; S.phase = 'ready'; keys = 0; held = null; document.getElementById('play')?.focus({ preventScroll: true }); });
}
