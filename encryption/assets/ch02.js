/* Chapter 02 — modular toolkit visuals */
(() => {
  'use strict';
  const { $, mod, gcd, egcd, inv, powmod, num, css } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };

  /* hero clock ticks */
  const ticks = $('#hero-clock-ticks');
  if (ticks) for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI - Math.PI / 2;
    ticks.append(el('text', { x: 140 + 92 * Math.cos(a), y: 155 + 92 * Math.sin(a), 'text-anchor': 'middle', 'font-size': 15, class: 'mono' }, i));
  }

  /* modular clock walk */
  const clock = $('#clock');
  function drawClock(stepsShown) {
    const a = num($('#clk-a'), 38), b = num($('#clk-b'), 27), n = Math.max(2, Math.min(40, num($('#clk-n'), 12)));
    const total = a + b, cx = 170, cy = 165, R = 130;
    clock.replaceChildren();
    clock.append(el('circle', { cx, cy, r: R, class: 'f-surface s-line', 'stroke-width': 2 }));
    const pos = k => { const t = mod(k, n) / n * 2 * Math.PI - Math.PI / 2; return [cx + R * Math.cos(t), cy + R * Math.sin(t)]; };
    for (let i = 0; i < n; i++) {
      const [x, y] = pos(i);
      clock.append(el('circle', { cx: x, cy: y, r: 4, class: 'f-ink' }));
      const t = i / n * 2 * Math.PI - Math.PI / 2;
      clock.append(el('text', { x: cx + (R - 22) * Math.cos(t), y: cy + (R - 22) * Math.sin(t) + 5, 'text-anchor': 'middle', 'font-size': n > 24 ? 10 : 13, class: 'mono muted' }, i));
    }
    const start = a, shown = Math.min(stepsShown, Math.abs(b)), dir = Math.sign(b) || 1;
    const trail = [];
    for (let s = 0; s <= shown; s++) {
      const [x, y] = pos(start + dir * s);
      const rr = R + 8 + (s / Math.max(1, Math.abs(b))) * 0; // keep on rim
      trail.push(`${x},${y}`);
    }
    if (trail.length > 1) clock.append(el('polyline', { points: trail.join(' '), fill: 'none', class: 's-public', 'stroke-width': 3, 'stroke-linejoin': 'round', opacity: .8 }));
    const [sx, sy] = pos(start), [ex, ey] = pos(start + dir * shown);
    clock.append(el('circle', { cx: sx, cy: sy, r: 9, fill: 'none', class: 's-math', 'stroke-width': 3 }));
    clock.append(el('line', { x1: cx, y1: cy, x2: ex, y2: ey, class: 's-secret', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    clock.append(el('circle', { cx: ex, cy: ey, r: 10, class: 'f-secret' }));
    const q = Math.floor(total / n), r = mod(total, n);
    const lines = [`a + b = ${a} + ${b} = ${total}`, `${total} = ${q}·${n} + ${r}`, `laps q = ${q}`, `land on r = ${r}`, '', `${a} ≡ ${mod(a, n)} (mod ${n}) — the start mark`];
    lines.forEach((t, i) => clock.append(el('text', { x: 345, y: 70 + i * 30, 'font-size': i === 3 ? 22 : 16, 'font-weight': i === 3 ? 700 : 400, class: 'mono', style: i === 3 ? 'fill:var(--secret)' : '' }, t)));
    $('#clk-cap').textContent = `Walked ${shown} of ${Math.abs(b)} steps from ${mod(a, n)}. ${shown === Math.abs(b) ? `Result: ${total} mod ${n} = ${r}.` : ''}`;
  }
  let walkTimer = 0;
  function walk() {
    clearInterval(walkTimer);
    const b = Math.abs(num($('#clk-b'), 27));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { drawClock(b); return; }
    let s = 0;
    walkTimer = setInterval(() => { drawClock(s); if (++s > b) clearInterval(walkTimer); }, Math.max(25, 1200 / Math.max(1, b)));
  }
  if (clock) { $('#clk-go').addEventListener('click', walk); ['#clk-a', '#clk-b', '#clk-n'].forEach(s => $(s).addEventListener('change', () => drawClock(1e9))); drawClock(1e9); }

  /* multiplication table mod n */
  const tbl = $('#multable');
  let selRow = 3;
  function drawTable() {
    const n = Math.max(3, Math.min(26, num($('#tbl-n'), 10)));
    if (selRow >= n) selRow = 1;
    tbl.replaceChildren();
    const size = Math.min(30, 380 / n), ox = 60, oy = 30;
    for (let a = 1; a < n; a++) {
      tbl.append(el('text', { x: ox - 8, y: oy + a * size - size / 2 + 4, 'text-anchor': 'end', 'font-size': 11, class: 'mono muted' }, a));
      tbl.append(el('text', { x: ox + (a - 1) * size + size / 2, y: oy - 8, 'text-anchor': 'middle', 'font-size': 11, class: 'mono muted' }, a));
      const hasInv = gcd(a, n) === 1;
      for (let b = 1; b < n; b++) {
        const v = a * b % n;
        const cell = el('rect', { x: ox + (b - 1) * size, y: oy + (a - 1) * size, width: size - 1, height: size - 1, rx: 2,
          fill: v === 1 ? 'var(--secret)' : v === 0 ? 'var(--attack-t)' : 'var(--soft)', opacity: a === selRow ? 1 : (hasInv ? .75 : .45) });
        cell.style.cursor = 'pointer';
        cell.addEventListener('click', () => { selRow = a; drawTable(); });
        tbl.append(cell);
        if (size >= 18) tbl.append(el('text', { x: ox + (b - 1) * size + size / 2, y: oy + (a - 1) * size + size / 2 + 4, 'text-anchor': 'middle', 'font-size': 10, class: 'mono', style: v === 1 ? 'fill:#fff;pointer-events:none' : 'pointer-events:none' }, v));
      }
    }
    tbl.append(el('rect', { x: ox - 2, y: oy + (selRow - 1) * size - 2, width: (n - 1) * size + 3, height: size + 3, fill: 'none', class: 's-public', 'stroke-width': 3, rx: 3 }));
    const i = inv(selRow, n), g = gcd(selRow, n);
    const units = []; for (let a = 1; a < n; a++) if (gcd(a, n) === 1) units.push(a);
    const tx = ox + (n - 1) * size + 20;
    [`row a = ${selRow}`, `gcd(${selRow}, ${n}) = ${g}`, i !== null ? `a⁻¹ = ${i}` : 'no inverse', i !== null ? `${selRow}·${i} = ${selRow * i} ≡ 1` : `multiples hit only`, i !== null ? '' : `multiples of ${g}`, '', `${units.length} of ${n - 1} rows`, `have an inverse`, `(that count is φ(${n}) = ${units.length})`]
      .forEach((t, k) => tbl.append(el('text', { x: Math.min(tx, 470), y: 60 + k * 24, 'font-size': 14, class: 'mono', style: k === 2 ? `fill:var(${i !== null ? '--secret' : '--attack'});font-weight:700` : '' }, t)));
    $('#tbl-cap').textContent = `Teal cells are products ≡ 1; pink cells are ≡ 0 (zero divisors — a sign that a shares a factor with ${n}).`;
  }
  if (tbl) { $('#tbl-n').addEventListener('input', drawTable); drawTable(); }

  /* Euclid ledger */
  function euclid() {
    const a = num($('#eu-a'), 17), n = num($('#eu-n'), 3120), out = $('#eu-out');
    if (a <= 0 || n <= 1 || a > 1e12 || n > 1e12) { out.textContent = 'Use positive numbers, n > 1, below 10¹².'; return; }
    const lines = ['Forward (remainders):'];
    let [r0, r1] = [n, mod(a, n)];
    while (r1 !== 0) { const q = Math.floor(r0 / r1); lines.push(`  ${r0} = ${q}·${r1} + ${r0 - q * r1}`); [r0, r1] = [r1, r0 - q * r1]; }
    const [g, x] = egcd(mod(a, n), n);
    lines.push(`gcd(${a}, ${n}) = ${g}`);
    if (g !== 1) lines.push(`→ gcd ≠ 1, so ${a} has NO inverse mod ${n}.`);
    else { const d = mod(x, n); lines.push(`Bézout: ${a}·(${x}) + ${n}·(${(g - mod(a, n) * x) / n}) = 1`, `inverse = ${x} mod ${n} = ${d}`, `check: ${a}·${d} = ${a * d} = ${Math.floor(a * d / n)}·${n} + ${mod(a * d, n)} ✓`); }
    out.textContent = lines.join('\n');
  }
  if ($('#eu-go')) { $('#eu-go').addEventListener('click', euclid); euclid(); }

  /* square-and-multiply ladder */
  const ladder = $('#ladder');
  function drawLadder() {
    const g = num($('#sm-g'), 5), e = Math.max(1, Math.min(4095, num($('#sm-e'), 13))), n = Math.max(2, num($('#sm-n'), 23));
    ladder.replaceChildren();
    const bits = e.toString(2).split('').reverse();
    const w = Math.min(110, 600 / bits.length);
    let sq = mod(g, n), acc = 1;
    const used = [];
    bits.forEach((bit, i) => {
      const x = 20 + i * w, on = bit === '1';
      if (on) { acc = acc * sq % n; used.push(`${g}^${2 ** i}≡${sq}`); }
      ladder.append(el('rect', { x, y: 60, width: w - 8, height: 70, rx: 10, fill: on ? 'var(--secret-t)' : 'var(--soft)', stroke: on ? 'var(--secret)' : 'var(--line)', 'stroke-width': 2 }));
      ladder.append(el('text', { x: x + (w - 8) / 2, y: 50, 'text-anchor': 'middle', 'font-size': 12, class: 'mono muted' }, `bit ${i} = ${bit}`));
      ladder.append(el('text', { x: x + (w - 8) / 2, y: 90, 'text-anchor': 'middle', 'font-size': w < 60 ? 10 : 13, class: 'mono' }, `${g}^${2 ** i}`));
      ladder.append(el('text', { x: x + (w - 8) / 2, y: 115, 'text-anchor': 'middle', 'font-size': w < 60 ? 12 : 17, 'font-weight': 700, class: 'mono' }, `≡ ${sq}`));
      if (i < bits.length - 1) { ladder.append(el('text', { x: x + w - 4, y: 150, 'text-anchor': 'middle', 'font-size': 11, class: 'mono faint' }, '²')); sq = sq * sq % n; }
    });
    const ok = powmod(g, e, n) === acc;
    ladder.append(el('text', { x: 20, y: 190, 'font-size': 15, class: 'mono' }, `${e} = ${e.toString(2)}₂ → multiply the green rungs: ${used.map(u => u.split('≡')[1]).join(' · ')}`));
    ladder.append(el('text', { x: 20, y: 222, 'font-size': 19, 'font-weight': 700, class: 'mono', style: 'fill:var(--secret)' }, `${g}^${e} mod ${n} = ${acc} ${ok ? '✓' : '✗'}`));
    ladder.append(el('text', { x: 20, y: 248, 'font-size': 13, class: 'muted' }, `${bits.length - 1} squarings + ${used.length - 1} multiplies (naive: ${e - 1} multiplies)`));
  }
  if (ladder) { $('#sm-go').addEventListener('click', drawLadder); drawLadder(); }

  /* power cycle */
  const cyc = $('#cycle');
  function drawCycle() {
    const a = num($('#cy-a'), 3), p = Math.max(3, Math.min(31, num($('#cy-p'), 7)));
    cyc.replaceChildren();
    const cx = 160, cy = 150, R = 115;
    const pos = v => { const t = v / p * 2 * Math.PI - Math.PI / 2; return [cx + R * Math.cos(t), cy + R * Math.sin(t)]; };
    for (let v = 0; v < p; v++) { const [x, y] = pos(v); cyc.append(el('circle', { cx: x, cy: y, r: 13, class: 'f-soft s-line' })); cyc.append(el('text', { x, y: y + 4, 'text-anchor': 'middle', 'font-size': 11, class: 'mono' }, v)); }
    const seq = []; let v = mod(a, p);
    for (let k = 1; k <= p; k++) { seq.push(v); if (v === 1 || v === 0) break; v = v * mod(a, p) % p; }
    let d = ''; seq.forEach((s, i) => { const [x, y] = pos(s); d += (i ? 'L' : 'M') + x + ' ' + y; });
    cyc.append(el('path', { d, fill: 'none', class: 's-public flow', 'stroke-width': 2.5 }));
    seq.forEach((s, i) => { const [x, y] = pos(s); cyc.append(el('circle', { cx: x, cy: y, r: 13, fill: s === 1 ? 'var(--secret)' : 'var(--public-t)', stroke: 'var(--public)' })); cyc.append(el('text', { x, y: y + 4, 'text-anchor': 'middle', 'font-size': 11, class: 'mono', style: s === 1 ? 'fill:#fff' : '' }, s)); });
    const prime = window.CA.isPrime(p);
    const order = seq[seq.length - 1] === 1 ? seq.length : null;
    const lines = seq.map((s, i) => `${a}^${i + 1} ≡ ${s}`).slice(0, 9);
    lines.forEach((t, i) => cyc.append(el('text', { x: 330, y: 40 + i * 24, 'font-size': 14, class: 'mono' }, t)));
    $('#cy-cap').textContent = order
      ? `${a} returns to 1 after ${order} steps (its "order"). ${prime ? `p = ${p} is prime, and ${order} divides p − 1 = ${p - 1} — that is Fermat.` : `${p} is not prime: the cycle length divides φ(${p}) instead.`}`
      : `${a} shares a factor with ${p}: its powers never reach 1.`;
  }
  if (cyc) { $('#cy-go').addEventListener('click', drawCycle); ['#cy-a', '#cy-p'].forEach(s => $(s).addEventListener('change', drawCycle)); drawCycle(); }

  /* CRT torus (3D) */
  const tor = $('#torus');
  if (tor) {
    let m1 = 3, m2 = 5;
    const update = () => { m1 = +$('#tor-a').value; m2 = +$('#tor-b').value; const L = m1 * m2 / gcd(m1, m2); $('#tor-cap').textContent = `path length ${L} of ${m1 * m2} spots ${L === m1 * m2 ? '— covers all: CRT works' : '— misses spots: some pairs have no solution'}`; };
    ['#tor-a', '#tor-b'].forEach(s => $(s).addEventListener('change', () => { update(); view.render(); }));
    update();
    const P = (u, v) => { const R = 1.15, r = 0.48; return [(R + r * Math.cos(u)) * Math.cos(v), r * Math.sin(u), (R + r * Math.cos(u)) * Math.sin(v)]; };
    const view = window.CA.orbit(tor, (ctx, project, st) => {
      const ink = css('--line'), accent = css('--public'), sec = css('--secret'), txt = css('--ink');
      const k = tor.width / 600; ctx.lineWidth = 1.5 * k; ctx.strokeStyle = ink;
      for (let i = 0; i < m1; i++) { ctx.beginPath(); for (let k = 0; k <= 60; k++) { const p = project(...P(i / m1 * 2 * Math.PI, k / 60 * 2 * Math.PI)); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); }
      for (let j = 0; j < m2; j++) { ctx.beginPath(); for (let k = 0; k <= 40; k++) { const p = project(...P(k / 40 * 2 * Math.PI, j / m2 * 2 * Math.PI)); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); }
      const L = m1 * m2 / gcd(m1, m2), shown = Math.min(L, Math.floor(st.t / 18) % (L + 12));
      const pts = []; for (let x = 0; x < L; x++) pts.push({ x, p: project(...P(x % m1 / m1 * 2 * Math.PI, x % m2 / m2 * 2 * Math.PI)) });
      ctx.strokeStyle = accent; ctx.lineWidth = 3.5 * k; ctx.beginPath();
      for (let x = 0; x <= Math.min(shown, L - 1); x++) { const a = pts[x].p, b = pts[(x + 1) % L].p; if (x < shown) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); } }
      ctx.stroke();
      pts.slice().sort((a, b) => b.p.z - a.p.z).forEach(({ x, p }) => {
        const vis = x <= shown;
        ctx.fillStyle = vis ? sec : ink; ctx.globalAlpha = p.z > 0.3 ? .55 : 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, 15 * k, 0, 7); ctx.fill();
        ctx.fillStyle = vis ? '#fff' : txt; ctx.font = `600 ${Math.round(15 * k)}px Consolas, monospace`; ctx.textAlign = 'center'; ctx.fillText(x, p.x, p.y + 5 * k);
        ctx.globalAlpha = 1;
      });
    }, { scale: 1.05, pitch: 0.6 });
  }

  /* zoom bars: digits of the modulus */
  const zb = $('#zoom-bars');
  if (zb) [['mod 23 (toy)', 2, '2 digits'], ['mod 3120 (toy RSA)', 4, '4 digits'], ['P-256 / secp256k1', 78, '78 digits'], ['RSA-2048 modulus', 617, '617 digits'], ['RSA-4096 modulus', 1234, '1,234 digits']]
    .forEach(([label, d, t]) => { const row = document.createElement('div'); row.className = 'zoom-row'; row.innerHTML = `<span>${label}</span><span class="zoom-bar"><i style="width:${Math.max(0.6, d / 1234 * 100)}%"></i></span><span class="mono">${t}</span>`; zb.append(row); });
})();
