/* © 2026 Andrei Dorofte. All rights reserved. */
/* Lily answers when you stroke her. It is her own picture, never redrawn: the pixels lean, sway and settle on springs. */
(() => {
  const pet = document.querySelector('button.lily'), img = pet && pet.querySelector('img');
  if (!img) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const IW = 480, IH = 404, SIDE = 40, UP = 60, DOWN = 14;      // the picture, and the room to move around it
  const cv = document.createElement('canvas'), wear = pet.querySelector('.wear');
  let gl, at = {}, frame = 0, then = 0, never = false;

  const VERT = `#version 300 es
in vec2 a; uniform vec4 room; out vec2 p;
void main(){ p = room.xy + (a*.5+.5)*room.zw; gl_Position = vec4(a.x,-a.y,0,1); }`;
  const FRAG = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform sampler2D pic; uniform vec2 hand, rub, lean, ears, paws; uniform float turn, tuft, brow, pant, press, blush, fine;
float blob(vec2 q, vec2 c, vec2 r){ q = (q-c)/r; return exp(-dot(q,q)); }
void main(){
  // the paws and the edge they hold stay still; the head, the ears and the hair move
  float held = smoothstep(292.,334.,p.y) * smoothstep(112.,142.,p.x);
  float head = 1. - held;
  vec2 q = p - vec2(285.,330.), d = lean + vec2(-turn*q.y, turn*q.x);
  d.y += press * smoothstep(330.,40.,p.y);
  d *= head;
  d.x += ears.x * smoothstep(232.,160.,p.x) * smoothstep(130.,390.,p.y);
  d.x += ears.y * smoothstep(388.,428.,p.x) * smoothstep(105.,330.,p.y) * head;
  d.x += tuft * smoothstep(82.,0.,p.y);
  d -= vec2(0.,brow) * (blob(p,vec2(252.,116.),vec2(40.,17.)) + blob(p,vec2(350.,107.),vec2(30.,15.)));
  d.y += pant * blob(p,vec2(328.,276.),vec2(40.,24.));
  d += rub * exp(-dot(p-hand,p-hand)/2600.) * head;
  d.y -= paws.x * blob(p,vec2(196.,345.),vec2(50.,26.)) + paws.y * blob(p,vec2(353.,348.),vec2(38.,24.));
  vec2 s = p - d, uv = s/vec2(480.,404.);
  // the sharpness is given, never guessed: some graphics chips guess wrong on the outermost pixels and draw a faint box
  vec4 c = textureLod(pic, uv, fine);
  c *= step(0.,uv.x) * step(0.,uv.y) * step(uv.x,1.) * step(uv.y,1.);
  float b = blush * min(1., blob(s,vec2(233.,213.),vec2(34.,19.)) + blob(s,vec2(390.,201.),vec2(24.,18.)));
  c.rgb *= mix(vec3(1.), vec3(1.,.71,.69), b);
  o = c;
}`;

  // no WebGL, or a browser that won't lend it the picture: she stays a still picture, and a click still works
  function start() {
    if (gl) return true;
    if (never) return false;
    try { if (ready()) return true; } catch (e) { /* fall through */ }
    gl = null; never = true; cv.remove(); pet.classList.remove('alive');
    return false;
  }
  function ready() {
    gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return false;
    const prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(prog, h); });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    lend();
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    ['room', 'hand', 'rub', 'lean', 'ears', 'paws', 'turn', 'tuft', 'brow', 'pant', 'press', 'blush', 'fine'].forEach(k => at[k] = gl.getUniformLocation(prog, k));
    gl.uniform4f(at.room, -SIDE, -UP, IW + 2 * SIDE, IH + UP + DOWN);
    const pc = (v, of) => v / of * 100 + '%';
    Object.assign(cv.style, { left: pc(-SIDE, IW), top: pc(-UP, IH), width: pc(IW + 2 * SIDE, IW), height: pc(IH + UP + DOWN, IH) });
    pet.append(cv);
    draw();
    if (!sane()) { lend(); draw(); if (!sane()) return false; }      // one more try, then she stays a still picture
    pet.classList.add('alive');
    // if the browser takes the canvas away, her still picture comes back
    cv.addEventListener('webglcontextlost', rest);
    return true;
  }
  function rest() { pet.classList.remove('alive'); cv.remove(); gl = null; never = true; if (wear) wear.style.transform = ''; }
  // her picture goes to the graphics chip by way of a plain canvas: handed over directly, a browser can lose it on the way
  function lend() {
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  }
  // a chip without her picture paints a black box, and says nothing. So look: her corner must be clear, and her face must have colour
  const dot = new Uint8Array(4);
  function sane() {
    const see = (x, y) => { gl.readPixels(Math.round((x + SIDE) / (IW + 2 * SIDE) * cv.width), Math.round((1 - (y + UP) / (IH + UP + DOWN)) * cv.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return dot; };
    return see(5, 5)[3] < 60 && [[300, 60], [233, 213], [390, 201], [250, 180]].some(([x, y]) => { const d = see(x, y); return d[3] > 200 && d[0] + d[1] + d[2] > 90; });
  }
  let looked = 0;
  function check(now) { if (gl && now - looked > 400) { looked = now; if (!sane()) { lend(); draw(); if (!sane()) rest(); } } }

  /* ---------- springs ---------- */
  const spring = (k, c) => ({ x: 0, v: 0, to: 0, k, c });
  const S = {
    leanX: spring(90, 13), leanY: spring(90, 12), turn: spring(80, 11), press: spring(150, 14),
    rubX: spring(170, 15), rubY: spring(170, 15), earL: spring(70, 5.5), earR: spring(85, 6), tuft: spring(190, 6),
    brow: spring(120, 14), blush: spring(18, 9),
  };
  const all = Object.values(S);
  const hand = { x: 285, y: 60, on: false, vx: 0, vy: 0, last: 0 };
  let joy = 0, told = false, t = 0, tapping = 0;
  // petting her never changes the page. Only wild rubbing does: faster than WILD, and kept up for LONG seconds (or a click)
  const WILD = 1550, LONG = 4;
  let moved = 0, speed = 0, wild = 0;

  function step(dt) {
    t += dt;
    const idle = performance.now() - hand.last > 260, on = hand.on ? 1 : 0;
    if (idle) { hand.vx = hand.vy = 0; joy = Math.max(0, joy - dt * (hand.on ? .16 : .42)); }
    if (joy < .3) told = false;
    speed += (moved / dt - speed) * Math.min(1, dt * 3); moved = 0;
    wild = speed > WILD ? wild + dt : Math.max(0, wild - dt * 2);
    if (wild > LONG) { wild = speed = 0; burst(); pet.dispatchEvent(new Event('wild')); }
    const side = (hand.x - 285) / 200, high = Math.max(0, 1 - hand.y / 210);
    const glee = Math.max(0, joy - .45) / .55;
    // she pushes up into the hand, and tips her head towards it
    S.turn.to = on * (side * .09 + hand.vx * .00004) + Math.sin(t * 21) * .016 * glee;
    S.leanX.to = on * (side * 12 + hand.vx * .005);
    S.leanY.to = on * -(6 + 5 * high);
    S.press.to = on * Math.min(9, Math.hypot(hand.vx, hand.vy) * .008) * high;
    S.rubX.to = on * Math.max(-20, Math.min(20, hand.vx * .024)); S.rubY.to = on * Math.max(-14, Math.min(14, hand.vy * .02));
    // ears and the tuft lag behind the head
    const pull = -S.turn.v * 26 - S.leanX.v * .1;
    S.earL.to = pull * 1.1; S.earR.to = pull; S.tuft.to = pull * .8 + S.rubX.x * high * .8;
    S.brow.to = on * (3 + 5 * joy); S.blush.to = Math.max(on * .25, Math.min(1, joy * 1.25));
    tapping += ((glee > .15 ? 1 : 0) - tapping) * Math.min(1, dt * 6);
    all.forEach(s => { s.v += (s.k * (s.to - s.x) - s.c * s.v) * dt; s.x += s.v * dt; });
  }
  function draw() {
    const still = calm.matches, m = still ? 0 : 1, w = Math.round(cv.clientWidth * Math.min(2.5, devicePixelRatio || 1)) || 560, h = Math.round(w * (IH + UP + DOWN) / (IW + 2 * SIDE));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(at.hand, hand.x, hand.y); gl.uniform2f(at.rub, S.rubX.x * m, S.rubY.x * m);
    gl.uniform2f(at.lean, S.leanX.x * m, S.leanY.x * m); gl.uniform2f(at.ears, S.earL.x * m, S.earR.x * m);
    const tap = Math.sin(t * 13);
    gl.uniform2f(at.paws, Math.max(0, tap) * 6 * tapping * m, Math.max(0, -tap) * 6 * tapping * m);
    gl.uniform1f(at.turn, S.turn.x * m); gl.uniform1f(at.tuft, S.tuft.x * m); gl.uniform1f(at.brow, S.brow.x * m); gl.uniform1f(at.press, S.press.x * m);
    gl.uniform1f(at.pant, (1 + Math.sin(t * 24)) * 2.6 * Math.min(1, joy * 1.5) * m); gl.uniform1f(at.blush, S.blush.x);
    gl.uniform1f(at.fine, Math.max(0, Math.log2((IW + 2 * SIDE) / w) - .5));
    if (wear) { // on the blog she wears things: they turn with her head, about the same point the picture does
      const near = .8 * Math.exp(-((295 - hand.x) ** 2 + (120 - hand.y) ** 2) / 6000), k = img.clientWidth / IW * m;
      wear.style.transform = `translate(${(S.leanX.x + S.rubX.x * near) * k}px,${(S.leanY.x + .8 * S.press.x + S.rubY.x * near) * k}px) rotate(${S.turn.x * m}rad)`;
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    frame = 0;
    if (!gl) return;
    let dt = Math.min(.05, (now - then) / 1000 || .016); then = now;
    for (let n = Math.ceil(dt / .009), i = 0; i < n; i++) step(dt / n);
    draw(); check(now);
    if (!gl) return;
    const settled = !hand.on && joy === 0 && tapping < .01 && all.every(s => Math.abs(s.x) < .02 && Math.abs(s.v) < .05);
    if (settled) { all.forEach(s => { s.x = s.v = 0; }); tapping = 0; draw(); return; }
    frame = requestAnimationFrame(loop);
  }
  const wake = () => { if (!frame && gl) { then = performance.now(); frame = requestAnimationFrame(loop); } };

  /* ---------- hearts, in the ink and the pink of her picture ---------- */
  let gone = 0;
  function heart(big) {
    if (calm.matches || pet.querySelectorAll('.heart').length > 9) return;
    const s = document.createElement('span'); s.className = 'heart'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg viewBox="0 0 24 22"><path d="M12 20C4.500 14.500 2 11 2 7.200 2 4.200 4.300 2 7 2c2.100 0 3.900 1.200 5 3.200C13.100 3.200 14.900 2 17 2c2.700 0 5 2.200 5 5.200 0 3.800-2.500 7.300-10 12.800z"/></svg>';
    const x = Math.max(60, Math.min(420, hand.x + (Math.random() - .5) * (big ? 260 : 70))), y = Math.max(-10, Math.min(170, hand.y - 30));
    s.style.left = x / IW * 100 + '%'; s.style.top = y / IH * 100 + '%'; s.style.width = (big ? 9 + Math.random() * 4 : 7 + Math.random() * 3) + '%';
    pet.append(s);
    const way = (Math.random() - .5) * 60, tip = (Math.random() - .5) * 40;
    s.animate([
      { transform: 'translate(-50%,-20%) scale(.2)', opacity: 0 },
      { transform: `translate(calc(-50% + ${way * .3}px),-90%) scale(1.1) rotate(${tip * .4}deg)`, opacity: 1, offset: .22 },
      { transform: `translate(calc(-50% + ${way}px),-430%) scale(.85) rotate(${tip}deg)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => s.remove();
  }

  const burst = () => { for (let i = 0; i < 6; i++) setTimeout(heart, i * 70, true); };

  /* ---------- the hand ---------- */
  let drag = 0, before = 0;
  function move(e) {
    if (e.pointerType === 'touch' && !e.buttons) return;
    if (!start()) return;
    const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * IW, y = (e.clientY - r.top) / r.height * IH, now = performance.now();
    // only her head and ears count, not the empty corners of the picture
    const on = ((x - 245) / 232) ** 2 + ((y - 205) / 200) ** 2 < 1;
    if (!on) { off(); return; }
    if (hand.on) {
      const dx = x - hand.x, dy = y - hand.y, gap = Math.max(8, now - hand.last) / 1000, far = Math.hypot(dx, dy);
      const lim = v => Math.max(-1600, Math.min(1600, v));
      hand.vx += (lim(dx / gap) - hand.vx) * .35; hand.vy += (lim(dy / gap) - hand.vy) * .35;
      joy = Math.min(1, joy + far / 1500);
      if (e.buttons) drag += far;
      gone += far; moved += far;
      if (joy > .25 && gone > 260) { gone = 0; heart(); }
      if (joy === 1 && !told) { told = true; burst(); }
    }
    hand.on = true; hand.x = x; hand.y = y; hand.last = now;
    wake();
  }
  function off() { hand.on = false; wild = 0; hand.vx = hand.vy = 0; wake(); }
  pet.addEventListener('pointerdown', e => { drag = 0; if (e.pointerType === 'touch') move(e); });
  pet.addEventListener('pointermove', move, { passive: true });
  ['pointerleave', 'pointercancel'].forEach(n => pet.addEventListener(n, off));
  pet.addEventListener('pointerup', e => { if (e.pointerType === 'touch') off(); });
  // stroking her with the button held down is not a click
  pet.addEventListener('click', e => { if (drag > 60) { e.stopImmediatePropagation(); drag = 0; } }, true);
  // something lands on her: her head dips, she blushes, and a heart comes out
  pet.addEventListener('gift', () => { if (!start()) return; joy = Math.max(joy, .7); S.press.v += 190; heart(true); wake(); });
  addEventListener('resize', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && gl) { looked = 0; wake(); } });
  img.draggable = false;
  // get her ready just before she comes into view, so the first stroke is instant
  new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); img.decode().then(start, () => {}); } }, { rootMargin: '400px' }).observe(pet);
})();
