/* Chapter 09 — RSA visuals */
(() => {
  'use strict';
  const { $, mod, gcd, inv, powmod, num, isPrime } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };

  /* permutation wheel */
  const wheel = $('#rsawheel');
  function drawWheel() {
    const p = num($('#rw-p'), 5), q = num($('#rw-q'), 11), e = num($('#rw-e'), 3);
    wheel.replaceChildren();
    const say = (t, bad) => wheel.append(el('text', { x: 20, y: 40, 'font-size': 16, class: 'mono', style: bad ? 'fill:var(--attack)' : '' }, t));
    if (!isPrime(p) || !isPrime(q) || p === q) return say('p and q must be two different primes (try 5 and 11).', true);
    const n = p * q, phi = (p - 1) * (q - 1);
    if (n > 150) return say(`n = ${n} is too big to draw — keep p·q ≤ 150.`, true);
    if (e < 2 || gcd(e, phi) !== 1) return say(`gcd(e, φ) = gcd(${e}, ${phi}) = ${gcd(e, phi)} ≠ 1 → no private d exists (E9.2 C).`, true);
    const d = inv(e, phi), m = mod(num($('#rw-m'), 7), n), c = powmod(m, e, n);
    const cx = 210, cy = 210, R = 180;
    const pos = v => { const t = v / n * 2 * Math.PI - Math.PI / 2; return [cx + R * Math.cos(t), cy + R * Math.sin(t)]; };
    wheel.append(el('circle', { cx, cy, r: R, fill: 'none', class: 's-line', 'stroke-width': 1.5 }));
    const hits = new Array(n).fill(0); let fixed = 0;
    for (let v = 0; v < n; v++) {
      const w = powmod(v, e, n); hits[w]++; if (w === v) fixed++;
      if (w === v) continue;
      const [x1, y1] = pos(v), [x2, y2] = pos(w);
      wheel.append(el('path', { d: `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`, fill: 'none', class: 's-line', 'stroke-width': 1, opacity: .7 }));
    }
    const [mx, my] = pos(m), [cx2, cy2] = pos(c);
    if (m !== c) {
      wheel.append(el('path', { d: `M${mx} ${my} Q${cx} ${cy} ${cx2} ${cy2}`, fill: 'none', class: 's-public', 'stroke-width': 4 }));
      wheel.append(el('path', { d: `M${cx2} ${cy2} Q${cx + (mx + cx2 - 2 * cx) * .35} ${cy + (my + cy2 - 2 * cy) * .35} ${mx} ${my}`, fill: 'none', class: 's-secret flow', 'stroke-width': 3 }));
    }
    for (let v = 0; v < n; v++) {
      const [x, y] = pos(v), on = v === m || v === c, small = n > 60;
      wheel.append(el('circle', { cx: x, cy: y, r: on ? 11 : (small ? 3 : 5), fill: v === m ? 'var(--public)' : v === c ? 'var(--secret)' : 'var(--ink)' }));
      if (!small || on) { const t = v / n * 2 * Math.PI - Math.PI / 2; wheel.append(el('text', { x: cx + (R + 18) * Math.cos(t), y: cy + (R + 18) * Math.sin(t) + 4, 'text-anchor': 'middle', 'font-size': on ? 14 : 10, 'font-weight': on ? 700 : 400, class: 'mono' }, v)); }
    }
    const perm = hits.every(h => h === 1);
    const lines = [
      [`n = ${p}·${q} = ${n}`, ''], [`φ = ${p - 1}·${q - 1} = ${phi}`, ''], [`e = ${e},  d = e⁻¹ mod ${phi} = ${d}`, ''], ['', ''],
      [`encrypt: ${m}^${e} mod ${n} = ${c}`, '--public'], [`decrypt: ${c}^${d} mod ${n} = ${powmod(c, d, n)}`, '--secret'], ['', ''],
      [perm ? `every c hit exactly once ✓` : 'not a permutation ✗', perm ? '--ok' : '--attack'], [`fixed points (m = c): ${fixed}`, ''],
    ];
    lines.forEach(([t, col], i) => wheel.append(el('text', { x: 440, y: 60 + i * 30, 'font-size': 16, 'font-weight': col ? 700 : 400, class: 'mono', style: col ? `fill:var(${col})` : '' }, t)));
    wheel.append(el('text', { x: 440, y: 350, 'font-size': 13, class: 'muted' }, 'Fixed points like 0, 1 and n−1 always map to themselves —'));
    wheel.append(el('text', { x: 440, y: 370, 'font-size': 13, class: 'muted' }, 'one more reason raw RSA needs padding.'));
  }
  if (wheel) { ['#rw-p', '#rw-q', '#rw-e', '#rw-m'].forEach(s => $(s).addEventListener('input', drawWheel)); drawWheel(); }

  /* cube-root attack, n = 59·71 = 4189, e = 3 */
  const cr = $('#cuberoot');
  if (cr) {
    const N = 4189, E = 3;
    let pad = 0;
    const icbrt = x => { let r = Math.round(Math.cbrt(x)); while (r ** 3 > x) r--; while ((r + 1) ** 3 <= x) r++; return r; };
    function draw() {
      const m = +$('#cr-m').value; $('#cr-mv').textContent = m;
      const usePad = $('#cr-pad').checked;
      const mm = usePad ? m + 64 * pad : m;
      const c = powmod(mm, E, N), root = icbrt(c), win = root ** 3 === c && root === mm;
      cr.replaceChildren();
      const x0 = 40, w = 780, maxM = 40, toX = v => x0 + (v - 1) / (maxM - 1) * w;
      cr.append(el('line', { x1: x0, y1: 150, x2: x0 + w, y2: 150, class: 's-line', 'stroke-width': 2 }));
      const lim = toX(16.12);
      cr.append(el('rect', { x: x0, y: 120, width: lim - x0, height: 60, fill: 'var(--attack-t)' }));
      cr.append(el('line', { x1: lim, y1: 105, x2: lim, y2: 195, class: 's-attack', 'stroke-width': 3 }));
      cr.append(el('text', { x: lim + 8, y: 115, 'font-size': 13, class: 'mono', style: 'fill:var(--attack)' }, 'm³ = n  (m ≈ 16.1)'));
      cr.append(el('text', { x: x0 + 6, y: 205, 'font-size': 13, class: 'muted' }, 'm³ < n: no wrap → cube root wins'));
      cr.append(el('text', { x: lim + 8, y: 205, 'font-size': 13, class: 'muted' }, 'm³ ≥ n: wraps around n → cube root fails'));
      for (let v = 1; v <= maxM; v += 1) cr.append(el('line', { x1: toX(v), y1: 145, x2: toX(v), y2: 155, class: 's-ink', 'stroke-width': v % 5 ? 1 : 2 }));
      cr.append(el('circle', { cx: toX(m), cy: 150, r: 12, fill: win ? 'var(--attack)' : 'var(--secret)' }));
      cr.append(el('text', { x: toX(m), y: 80, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, class: 'mono', style: `fill:var(${win ? '--attack' : '--secret'})` }, win ? 'BROKEN' : 'safe here'));
      $('#cr-out').textContent = [
        usePad ? `padded m′ = m + 64·r = ${m} + 64·${pad} = ${mm}   (r random, fresh each time)` : `m = ${m}`,
        `c = ${mm}³ mod ${N} = ${c}${mm ** 3 < N ? '   (no reduction happened!)' : `   (${mm}³ = ${mm ** 3} wrapped ${Math.floor(mm ** 3 / N)} times)`}`,
        `Eve: ∛${c} → ${root}${root ** 3 === c ? ' exactly' : ' (not exact)'}  →  ${win ? `recovers m = ${root} ✗` : 'nothing useful ✓'}`,
      ].join('\n');
    }
    $('#cr-m').addEventListener('input', draw);
    $('#cr-pad').addEventListener('change', () => { pad = 1 + Math.floor(Math.random() * 60); draw(); });
    draw();
  }
})();
