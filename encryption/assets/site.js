/* Cipher Atlas — shared behaviour + tiny maths and 3D helpers (no libraries). */
(() => {
  'use strict';
  const root = document.documentElement;
  const KEY = 'cipher-atlas-theme';

  /* theme */
  const themeBtn = document.querySelector('.theme-btn');
  function applyTheme(t) {
    root.dataset.theme = t;
    if (themeBtn) { themeBtn.textContent = t === 'dark' ? '☀' : '☾'; themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); }
    window.dispatchEvent(new CustomEvent('themechange'));
  }
  applyTheme(root.dataset.theme || 'light');
  themeBtn?.addEventListener('click', () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(t);
    try { localStorage.setItem(KEY, t); } catch (e) { /* private mode: theme just won't persist */ }
  });

  /* mobile menu */
  const menuBtn = document.querySelector('.menu-btn');
  menuBtn?.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  document.querySelectorAll('.side a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('nav-open')));

  /* on-this-page list built from section headings */
  const toc = document.querySelector('.side .toc');
  if (toc) {
    document.querySelectorAll('main section.block[id] > h2').forEach(h => {
      const a = document.createElement('a');
      a.href = '#' + h.parentElement.id;
      a.textContent = h.textContent;
      toc.appendChild(a);
    });
    if (!toc.children.length) toc.previousElementSibling?.remove();
  }
})();

/* ───────── shared helpers, available as window.CA ───────── */
window.CA = (() => {
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const mod = (a, n) => ((a % n) + n) % n;
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
  /* extended Euclid: returns [g, x, y] with a·x + b·y = g */
  function egcd(a, b) {
    let [r0, r1, s0, s1, t0, t1] = [a, b, 1, 0, 0, 1];
    while (r1 !== 0) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; [t0, t1] = [t1, t0 - q * t1]; }
    return [r0, s0, t0];
  }
  function inv(a, n) { const [g, x] = egcd(mod(a, n), n); return g === 1 ? mod(x, n) : null; }
  /* modular power with BigInt so nothing overflows */
  function powmod(b, e, n) {
    let B = BigInt(b), E = BigInt(e), N = BigInt(n), r = 1n;
    if (N === 1n) return 0;
    B = ((B % N) + N) % N;
    while (E > 0n) { if (E & 1n) r = r * B % N; B = B * B % N; E >>= 1n; }
    return Number(r);
  }
  const num = (el, fallback) => { const v = parseInt(el.value, 10); return Number.isFinite(v) ? v : fallback; };
  const isPrime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const $ = (s, r = document) => r.querySelector(s);

  /* Hand-made 3D: drag to rotate, project with simple perspective. */
  function orbit(canvas, draw, opts = {}) {
    const ctx = canvas.getContext('2d');
    const state = { yaw: opts.yaw ?? 0.7, pitch: opts.pitch ?? 0.45, auto: opts.auto ?? true, t: 0 };
    let dragging = false, lx = 0, ly = 0, raf = 0;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) state.auto = false;
    canvas.classList.add('drag');
    canvas.addEventListener('pointerdown', e => { dragging = true; state.auto = false; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      state.yaw += (e.clientX - lx) * 0.01; state.pitch = Math.max(-1.4, Math.min(1.4, state.pitch + (e.clientY - ly) * 0.01));
      lx = e.clientX; ly = e.clientY; render();
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    function project(x, y, z) {
      const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw), cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      const y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const d = opts.dist ?? 6, s = (opts.scale ?? 1) * Math.min(canvas.width, canvas.height) * 0.42 * d / (d + z2);
      return { x: canvas.width / 2 + x1 * s, y: canvas.height / 2 - y1 * s, z: z2, s };
    }
    function render() { ctx.clearRect(0, 0, canvas.width, canvas.height); draw(ctx, project, state); }
    function loop() { if (state.auto) state.yaw += 0.004; state.t += 1; render(); raf = requestAnimationFrame(loop); }
    const io = new IntersectionObserver(es => es.forEach(en => {
      cancelAnimationFrame(raf);
      if (en.isIntersecting) { if (reduce) render(); else loop(); }
    }));
    io.observe(canvas);
    window.addEventListener('themechange', render);
    render();
    return { state, render };
  }
  return { css, mod, gcd, egcd, inv, powmod, num, isPrime, $, orbit };
})();
