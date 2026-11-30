// Seosale – анимации и эффекты лендинга
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const COLORS = ['255,46,77', '61,91,255', '0,229,255'];

  function fit(cv) {
    const r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    return { w: r.width, h: r.height, ctx: cv.getContext('2d') };
  }
  // Рисует, только пока canvas на экране
  function onScreen(el, cb) {
    new IntersectionObserver(([e]) => cb(e.isIntersecting)).observe(el);
  }

  /* 1. Фон шапки: сеть «аукциона» – узлы-объявления и связи, реагирует на курсор */
  const net = document.getElementById('net');
  if (net) {
    let S, pts = [], mouse = { x: -999, y: -999 }, run = true;
    const init = () => {
      S = fit(net);
      const n = Math.round(Math.min(90, S.w * S.h / 16000));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * S.w, y: Math.random() * S.h,
        vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
        c: Math.random() < .14 ? 0 : (Math.random() < .5 ? 1 : 2),
        r: Math.random() * 1.6 + .6, p: Math.random() * 6.28
      }));
    };
    const draw = (t) => {
      const { ctx, w, h } = S;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const a of pts) {
        if (!reduce) { a.x += a.vx; a.y += a.vy; }
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
        const dx = a.x - mouse.x, dy = a.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 140 && !reduce) { a.x += dx / d * .9; a.y += dy / d * .9; }
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 130) {
          ctx.strokeStyle = `rgba(${COLORS[a.c === 0 ? 0 : b.c]},${(1 - d / 130) * .22})`;
          ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      for (const a of pts) {
        const pulse = a.c === 0 ? (Math.sin(t / 500 + a.p) + 1) / 2 : 0;
        ctx.fillStyle = `rgba(${COLORS[a.c]},${.55 + pulse * .45})`;
        ctx.shadowColor = `rgba(${COLORS[a.c]},.9)`; ctx.shadowBlur = a.c === 0 ? 8 + pulse * 10 : 4;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r + pulse * 1.4, 0, 6.29); ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (run && !reduce) requestAnimationFrame(draw);
    };
    init(); requestAnimationFrame(draw);
    addEventListener('resize', init);
    net.parentElement.addEventListener('pointermove', e => { const r = net.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    net.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    onScreen(net, v => { const was = run; run = v; if (v && !was && !reduce) requestAnimationFrame(draw); });
  }

  /* 2. Инфографика: поток бюджета через воронку, часть «утекает» на каждом шаге */
  const flow = document.getElementById('flow');
  if (flow) {
    let S, parts = [], run = false, last = 0;
    const init = () => { S = fit(flow); };
    // Границы воронки в долях высоты (совпадают с SVG 1200×260)
    const top = x => (20 + 80 * x) / 260, bot = x => (240 - 80 * x) / 260;
    const gates = [.25, .5, .75], leak = [.42, .38, .45];
    const spawn = () => {
      const t = Math.random();
      parts.push({ x: 0, t, v: .0018 + Math.random() * .0012, out: false, vy: 0, life: 1, g: 0 });
    };
    const draw = (now) => {
      const { ctx, w, h } = S;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (now - last > 38) { spawn(); last = now; }
      for (const p of parts) {
        if (!p.out) {
          p.x += p.v;
          if (p.g < 3 && p.x >= gates[p.g]) { if (Math.random() < leak[p.g]) { p.out = true; p.vy = (p.t < .5 ? -1 : 1) * (.6 + Math.random()); } p.g++; }
        } else { p.x += p.v * .4; p.vy *= 1.03; p.life -= .018; }
        const y0 = top(Math.min(p.x, 1)), y1 = bot(Math.min(p.x, 1));
        p.y = p.out ? (p.y ?? 0) + p.vy : (y0 + (y1 - y0) * (.12 + p.t * .76)) * h;
        const px = p.x * w;
        const col = p.out ? '138,147,171' : (p.x > .75 ? COLORS[0] : p.x > .4 ? COLORS[2] : COLORS[1]);
        ctx.fillStyle = `rgba(${col},${p.out ? p.life * .6 : .95})`;
        ctx.shadowColor = `rgba(${col},1)`; ctx.shadowBlur = p.out ? 0 : (p.x > .75 ? 12 : 6);
        ctx.beginPath(); ctx.arc(px, p.y, p.x > .75 && !p.out ? 2.8 : 2, 0, 6.29); ctx.fill();
      }
      ctx.shadowBlur = 0;
      parts = parts.filter(p => p.x < 1.02 && p.life > 0);
      if (run) requestAnimationFrame(draw);
    };
    init(); addEventListener('resize', init);
    // Сразу заполняем воронку, чтобы поток не начинался с пустоты
    for (let i = 0; i < 240; i++) { spawn(); const p = parts[parts.length - 1]; p.x = Math.random(); p.g = gates.filter(g => p.x >= g).length;
      if (Math.random() < 1 - Math.pow(.6, p.g)) parts.pop(); }
    if (reduce) { run = false; requestAnimationFrame(draw); }
    else onScreen(flow, v => { const was = run; run = v; if (v && !was) requestAnimationFrame(draw); });
  }

  /* 3. Счётчики цифр */
  const fmt = n => n.toLocaleString('ru-RU');
  document.querySelectorAll('[data-to]').forEach(el => {
    const to = +el.dataset.to;
    if (reduce) return;
    el.textContent = '0';
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), dur = 1600;
      const step = t => { const k = Math.min(1, (t - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = fmt(v); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: .6 });
    io.observe(el);
  });

  /* 4. Портрет слегка поворачивается за курсором */
  const por = document.getElementById('portrait');
  if (por && !reduce && matchMedia('(pointer:fine)').matches) {
    por.parentElement.addEventListener('pointermove', e => {
      const r = por.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      por.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg'); por.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
    });
    por.parentElement.addEventListener('pointerleave', () => { por.style.setProperty('--ry', '0deg'); por.style.setProperty('--rx', '0deg'); });
  }

  /* 6. Футер: кнопка «наверх», GSAP-параллакс и магнитные кнопки */
  document.getElementById('cfTop')?.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  if (window.gsap && !reduce) {
    const wrap = document.querySelector('.cf-wrap');
    if (window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.fromTo('#cfGiant', { y: '10vh', scale: .8, opacity: 0 }, { y: 0, scale: 1, opacity: 1, ease: 'power1.out',
        scrollTrigger: { trigger: wrap, start: 'top 80%', end: 'bottom bottom', scrub: 1 } });
      gsap.fromTo('[data-cf-reveal]', { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: .15, ease: 'power3.out',
        scrollTrigger: { trigger: wrap, start: 'top 60%', end: 'bottom bottom', scrub: 1 } });
    }
    if (matchMedia('(pointer:fine)').matches) {
      document.querySelectorAll('[data-magnetic]').forEach(el => {
        gsap.set(el, { transformPerspective: 600 });
        el.addEventListener('mousemove', e => {
          const r = el.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
          gsap.to(el, { x: x * .4, y: y * .4, rotationX: -y * .15, rotationY: x * .15, scale: 1.05, ease: 'power2.out', duration: .4 });
        });
        el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, rotationX: 0, rotationY: 0, scale: 1, ease: 'elastic.out(1, 0.3)', duration: 1.2 }));
      });
    }
  }

  /* 7. Блик за курсором внутри кнопок */
  document.querySelectorAll('.btn, .cf-pill').forEach(b => b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty('--bx', (e.clientX - r.left) + 'px'); b.style.setProperty('--by', (e.clientY - r.top) + 'px');
  }));

  /* 5. Подсветка карточек за курсором */
  document.querySelectorAll('.case').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));
})();
