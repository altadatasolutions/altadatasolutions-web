/* Credencial con lanyard: cinta con física (Verlet), tarjeta arrastrable que se mece y da vuelta al tocarla.
   Inicia cada [data-lanyard]. Se pausa fuera de pantalla y respeta "reducir movimiento". */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let uid = 0;
  document.querySelectorAll('[data-lanyard]').forEach((stage) => {
    const card = stage.querySelector('.ly-card'); if (!card) return;
    const full = stage.classList.contains('lanyard--full');
    const id = 'ly-path-' + (++uid);
    const label = stage.dataset.strapText || 'ALTADATA SOLUTIONS';
    stage.insertAdjacentHTML('afterbegin',
      `<div class="ly-rail" aria-hidden="true"></div>
       <svg class="ly-strap" aria-hidden="true"><defs><path id="${id}" d=""/></defs>
         <use href="#${id}" class="ly-band"/><use href="#${id}" class="ly-edge"/>
         <text class="ly-text" dy="4"><textPath href="#${id}" startOffset="18">${(label + ' · ').repeat(3)}</textPath></text></svg>
       <div class="ly-ring" aria-hidden="true"></div>`);
    const path = stage.querySelector('#' + id), ring = stage.querySelector('.ly-ring');
    card.querySelectorAll('.ly-bars').forEach((el, j) => { let s = 616 + j * 1410; for (let i = 0; i < 34; i++) { s = (s * 9301 + 49297) % 233280; const b = document.createElement('i'); b.style.width = (1 + Math.floor(s / 233280 * 3.2)) + 'px'; if (i % 7 === 3) b.style.opacity = '0'; el.appendChild(b); } });

    const CW = 300, N = 14;
    let W = 0, H = 0, anchor, seg, pts = [], drag = null, angle = 0, av = 0, running = false, visible = true, last = 0;
    function layout() {
      const r = stage.getBoundingClientRect(); W = r.width; H = r.height;
      const top = full ? 38 : 4;
      const len = full ? Math.max(150, Math.min(260, H * 0.3)) : 120;
      anchor = { x: full && W >= 760 ? W * 0.62 : W / 2, y: top };
      seg = len / (N - 1);
      if (!pts.length) for (let i = 0; i < N; i++) pts.push({ x: anchor.x + i * 6, y: anchor.y + i * seg, px: anchor.x + i * 6 - 4, py: anchor.y + i * seg });
    }
    function pin() { pts[0].x = anchor.x; pts[0].y = anchor.y; if (drag) { const e = pts[N - 1]; e.x = drag.x; e.y = drag.y; } }
    function step(dt) {
      for (let i = 1; i < N; i++) { const p = pts[i]; const vx = (p.x - p.px) * .985, vy = (p.y - p.py) * .985; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 1800 * dt * dt * (i === N - 1 ? 2.6 : 1); }
      pin();
      for (let it = 0; it < 14; it++) {
        for (let i = 0; i < N - 1; i++) {
          const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = (d - seg) / d;
          if (d < seg && !drag) continue;
          const ia = i === 0 ? 0 : .5, ib = (drag && i + 1 === N - 1) ? 0 : (i === 0 ? 1 : .5);
          a.x += dx * diff * ia; a.y += dy * diff * ia; b.x -= dx * diff * ib; b.y -= dy * diff * ib;
        }
        pin();
      }
      const a = pts[N - 3], b = pts[N - 1], target = Math.atan2(b.x - a.x, b.y - a.y) * -.9;
      av += (target - angle) * 60 * dt; av *= Math.pow(.02, dt); angle += av * dt;
    }
    function draw() {
      let d = `M${pts[0].x.toFixed(1)},${(pts[0].y - 6).toFixed(1)}`;
      for (let i = 1; i < N - 1; i++) { const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2; d += ` Q${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`; }
      const e = pts[N - 1]; d += ` L${e.x.toFixed(1)},${e.y.toFixed(1)}`;
      path.setAttribute('d', d);
      ring.style.left = e.x + 'px'; ring.style.top = e.y + 'px';
      card.style.transformOrigin = `${CW / 2}px -4px`;
      card.style.transform = `translate(${e.x - CW / 2}px, ${e.y + 4}px) rotate(${angle}rad)`;
    }
    const settle = () => { for (let i = 0; i < 600; i++) step(1 / 120); draw(); };
    function loop(t) { if (!running) return; const dt = Math.min(1 / 30, (t - (last || t)) / 1000); last = t; for (let i = 0; i < 3; i++) step(dt / 3); draw(); requestAnimationFrame(loop); }
    const play = () => { if (reduce || running || !visible || document.hidden) return; running = true; last = 0; requestAnimationFrame(loop); };
    const pause = () => { running = false; };
    layout();
    new ResizeObserver(() => { layout(); if (!running) settle(); }).observe(stage);
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? play() : pause(); }).observe(stage);
    document.addEventListener('visibilitychange', () => document.hidden ? pause() : play());
    if (reduce) settle(); else play();

    let down = null;
    card.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('a, button')) return;
      const r = stage.getBoundingClientRect(), e = pts[N - 1];
      down = { x: ev.clientX, y: ev.clientY, ox: e.x - (ev.clientX - r.left), oy: e.y - (ev.clientY - r.top), moved: false };
      card.setPointerCapture(ev.pointerId);
    });
    card.addEventListener('pointermove', (ev) => {
      if (!down) return;
      if (!down.moved && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 5) { down.moved = true; card.classList.add('is-drag'); play(); }
      if (down.moved) { const r = stage.getBoundingClientRect(); drag = { x: Math.max(20, Math.min(W - 20, ev.clientX - r.left + down.ox)), y: Math.max(40, Math.min(H - 40, ev.clientY - r.top + down.oy)) }; if (reduce) { for (let i = 0; i < 6; i++) step(1 / 120); draw(); } }
    });
    const up = () => { if (!down) return; if (!down.moved) card.classList.toggle('is-flipped'); drag = null; down = null; card.classList.remove('is-drag'); if (reduce) settle(); };
    card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
    card.querySelectorAll('.ly-flip').forEach((b) => b.addEventListener('click', () => card.classList.toggle('is-flipped')));
  });
})();
