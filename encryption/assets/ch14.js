/* Chapter 14 — lattices and the LWE cost landscape */
(() => {
  'use strict';
  const { $, css } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };

  const G1 = [4, 1], G2 = [-1, 3], B2 = [11, 6]; // B2 = G2 + 3·G1
  const pts = [];
  for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) pts.push([i * G1[0] + j * G2[0], i * G1[1] + j * G2[1]]);
  /* Babai round-off in basis (u, v) */
  function babai(t, u, v) {
    const det = u[0] * v[1] - u[1] * v[0];
    const a = (t[0] * v[1] - t[1] * v[0]) / det, b = (u[0] * t[1] - u[1] * t[0]) / det;
    const A = Math.round(a), B = Math.round(b);
    return [A * u[0] + B * v[0], A * u[1] + B * v[1]];
  }
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const closest = t => pts.reduce((best, p) => dist(p, t) < dist(best, t) ? p : best, pts[0]);

  function drawLattice(svg, W, H, S, opts) {
    const cx = W / 2, cy = H / 2, X = p => cx + p[0] * S, Y = p => cy - p[1] * S;
    svg.replaceChildren();
    for (const p of pts) if (Math.abs(X(p) - cx) < W / 2 - 6 && Math.abs(Y(p) - cy) < H / 2 - 6) svg.append(el('circle', { cx: X(p), cy: Y(p), r: S > 14 ? 3.5 : 3, class: 'f-ink', opacity: .55 }));
    const arrow = (v, cls, label) => {
      svg.append(el('line', { x1: cx, y1: cy, x2: X(v), y2: Y(v), class: cls, 'stroke-width': 4, 'stroke-linecap': 'round' }));
      if (label) svg.append(el('text', { x: X(v) + 6, y: Y(v) - 6, 'font-size': 12, class: 'mono' }, label));
    };
    arrow(G1, 's-secret', opts.labels ? '(4,1)' : '');
    arrow(opts.bad ? B2 : G2, opts.bad ? 's-public' : 's-secret', opts.labels ? (opts.bad ? '(11,6)' : '(−1,3)') : '');
    // fundamental cell
    const v = opts.bad ? B2 : G2;
    svg.append(el('path', { d: `M${cx} ${cy} L${X(G1)} ${Y(G1)} L${X([G1[0] + v[0], G1[1] + v[1]])} ${Y([G1[0] + v[0], G1[1] + v[1]])} L${X(v)} ${Y(v)}Z`, fill: opts.bad ? 'var(--public-t)' : 'var(--secret-t)', opacity: .7 }));
    if (opts.target) {
      const t = opts.target, c = closest(t), r = babai(t, G1, opts.bad ? B2 : G2);
      svg.append(el('line', { x1: X(t), y1: Y(t), x2: X(c), y2: Y(c), class: 's-secret', 'stroke-width': 2.5 }));
      svg.append(el('line', { x1: X(t), y1: Y(t), x2: X(r), y2: Y(r), class: 's-public', 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }));
      svg.append(el('circle', { cx: X(c), cy: Y(c), r: 8, fill: 'none', class: 's-secret', 'stroke-width': 3 }));
      svg.append(el('circle', { cx: X(r), cy: Y(r), r: 11, fill: 'none', class: 's-public', 'stroke-width': 3 }));
      svg.append(el('path', { d: `M${X(t) - 7} ${Y(t)}h14M${X(t)} ${Y(t) - 7}v14`, class: 's-attack', 'stroke-width': 3 }));
      return { t, c, r };
    }
    return null;
  }

  const hero = $('#hero-lattice');
  if (hero) drawLattice(hero, 440, 300, 13, { bad: true, target: [6.6, 9.4] });

  const svg = $('#lattice');
  if (svg) {
    let target = [7.3, 8.6];
    const S = 16;
    const render = () => {
      const bad = document.querySelector('input[name=lb]:checked').value === 'bad';
      const res = drawLattice(svg, 880, 380, S, { bad, target, labels: true });
      const f = p => `(${p.map(v => +v.toFixed(1)).join(', ')})`;
      const ok = res.c[0] === res.r[0] && res.c[1] === res.r[1];
      $('#lt-out').textContent = `target ${f(res.t)}\nclosest lattice point ${f(res.c)}  distance ${dist(res.t, res.c).toFixed(2)}\nrounding in the ${bad ? 'bad' : 'good'} basis → ${f(res.r)}  distance ${dist(res.t, res.r).toFixed(2)}  ${ok ? '✓ found it' : '✗ wrong point'}`;
    };
    svg.addEventListener('click', e => {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      target = [(p.x - 440) / S, (190 - p.y) / S]; render();
    });
    document.querySelectorAll('input[name=lb]').forEach(r => r.addEventListener('change', render));
    $('#lt-rand').addEventListener('click', () => { target = [(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 18]; render(); });
    render();
  }

  /* 3D cost landscape over Z_17^2 */
  const cv = $('#cost3d');
  if (cv) {
    const c = x => ((x % 17) + 17 + 8) % 17 - 8;
    const J = (b, s) => c(b[0] - (2 * s[0] + s[1])) ** 2 + c(b[1] - (s[0] + 3 * s[1])) ** 2;
    let b = [4, 7];
    const pick = () => {
      b = document.querySelector('input[name=cb]:checked').value === '47' ? [4, 7] : [5, 6];
      let min = [0, 0];
      for (let x = 0; x < 17; x++) for (let y = 0; y < 17; y++) if (J(b, [x, y]) < J(b, min)) min = [x, y];
      const low = []; for (let x = 0; x < 17; x++) for (let y = 0; y < 17; y++) if (J(b, [x, y]) <= 2) low.push(`(${x},${y}):${J(b, [x, y])}`);
      $('#cs-out').textContent = `minimum J = ${J(b, min)} at (${min}); true (1,2) has J = ${J(b, [1, 2])}; J ≤ 2: ${low.length} candidates`;
    };
    document.querySelectorAll('input[name=cb]').forEach(r => r.addEventListener('change', () => { pick(); view.render(); }));
    pick();
    const P = (x, y, h) => [(x - 8) / 8 * 1.3, h / 128 * 1.5 - 0.7, (y - 8) / 8 * 1.3];
    const view = window.CA.orbit(cv, (ctx, project) => {
      const k = cv.width / 600, line = css('--line'), ink = css('--ink');
      // floor frame
      ctx.strokeStyle = line; ctx.lineWidth = 1.5 * k; ctx.beginPath();
      [[0, 0], [16, 0], [16, 16], [0, 16], [0, 0]].forEach(([x, y], i) => { const p = project(...P(x, y, 0)); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
      // mesh lines coloured by height
      const col = h => `hsl(${170 - h / 128 * 170}, 60%, ${css('--paper').startsWith('#1') ? 60 : 42}%)`;
      ctx.lineWidth = 1.3 * k;
      for (let x = 0; x < 17; x++) for (let y = 0; y < 17; y++) {
        const h = J(b, [x, y]), p = project(...P(x, y, h));
        if (x < 16) { const h2 = J(b, [x + 1, y]), q = project(...P(x + 1, y, h2)); ctx.strokeStyle = col((h + h2) / 2); ctx.globalAlpha = .7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        if (y < 16) { const h2 = J(b, [x, y + 1]), q = project(...P(x, y + 1, h2)); ctx.strokeStyle = col((h + h2) / 2); ctx.globalAlpha = .7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      // axis labels
      ctx.fillStyle = ink; ctx.font = `600 ${14 * k}px Consolas, monospace`; ctx.textAlign = 'center';
      const lx = project(...P(16, -1.5, 0)), ly = project(...P(-1.5, 16, 0)), l0 = project(...P(-1, -1, 0));
      ctx.fillText('s′₁ →16', lx.x, lx.y); ctx.fillText('s′₂ →16', ly.x, ly.y); ctx.fillText('0', l0.x, l0.y);
      // markers
      let min = [0, 0]; for (let x = 0; x < 17; x++) for (let y = 0; y < 17; y++) if (J(b, [x, y]) < J(b, min)) min = [x, y];
      const dot = (s, color, label, dy) => { const p = project(...P(s[0], s[1], J(b, s))); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, 9 * k, 0, 7); ctx.fill(); ctx.fillStyle = ink; ctx.fillText(label, p.x, p.y + dy * k); };
      const same = min[0] === 1 && min[1] === 2;
      if (!same) dot(min, css('--attack'), `min (${min}) J=0`, -16);
      dot([1, 2], css('--secret'), `true (1,2) J=${J(b, [1, 2])}`, 26);
    }, { scale: 1.0, pitch: 0.55, yaw: 0.9 });
  }
})();
