/* Chapter 13 — quantum attacks: period track + Grover dial */
(() => {
  'use strict';
  const { $, gcd, powmod, num } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };

  /* hero: 7^x mod 15 bars */
  const hero = $('#hero-period');
  if (hero) {
    const seq = Array.from({ length: 12 }, (_, x) => powmod(7, x, 15));
    seq.forEach((v, x) => {
      const h = v / 15 * 190, X = 24 + x * 33;
      hero.append(el('rect', { x: X, y: 230 - h, width: 24, height: h, rx: 4, fill: x % 4 === 0 ? 'var(--secret)' : 'var(--proof)', opacity: x % 4 === 0 ? 1 : .55 }));
      hero.append(el('text', { x: X + 12, y: 225 - h, 'text-anchor': 'middle', 'font-size': 12, class: 'mono' }, v));
      hero.append(el('text', { x: X + 12, y: 250, 'text-anchor': 'middle', 'font-size': 11, class: 'mono faint' }, x));
    });
    [0, 4, 8].forEach(x => hero.append(el('path', { d: `M${36 + x * 33} 268 q${66} 24 ${132} 0`, fill: 'none', class: 's-public', 'stroke-width': 2.5 })));
    hero.append(el('text', { x: 24, y: 24, 'font-size': 15, class: 'mono' }, '7ˣ mod 15  →  period r = 4'));
    hero.append(el('text', { x: 24, y: 296, 'font-size': 12, class: 'muted' }, 'gcd(7² − 1, 15) = 3 · gcd(7² + 1, 15) = 5'));
  }

  /* period track */
  const svg = $('#ptrack');
  function drawTrack() {
    const a = num($('#pt-a'), 7), N = Math.max(3, Math.min(400, num($('#pt-n'), 15)));
    const out = $('#pt-out');
    svg.replaceChildren();
    const g = gcd(a, N);
    let r = null;
    if (g === 1) for (let x = 1; x <= N; x++) if (powmod(a, x, N) === 1) { r = x; break; }
    const len = Math.min(48, Math.max(12, r ? Math.min(3 * r + 1, 48) : 16));
    const w = 840 / len;
    for (let x = 0; x < len; x++) {
      const v = powmod(a, x, N), h = Math.max(2, v / (N - 1) * 200), X = 24 + x * w, start = r && x % r === 0;
      svg.append(el('rect', { x: X, y: 240 - h, width: Math.max(3, w - 4), height: h, rx: 3, fill: start ? 'var(--secret)' : 'var(--proof)', opacity: start ? 1 : .5 }));
      if (w > 22) svg.append(el('text', { x: X + w / 2 - 2, y: 234 - h, 'text-anchor': 'middle', 'font-size': 11, class: 'mono' }, v));
      if (w > 14 || x % 5 === 0) svg.append(el('text', { x: X + w / 2 - 2, y: 258, 'text-anchor': 'middle', 'font-size': 10, class: 'mono faint' }, x));
    }
    if (r) for (let k = 0; (k + 1) * r < len; k++) {
      const x0 = 24 + k * r * w + w / 2, x1 = 24 + (k + 1) * r * w + w / 2;
      svg.append(el('path', { d: `M${x0} 272 Q${(x0 + x1) / 2} 300 ${x1} 272`, fill: 'none', class: 's-public', 'stroke-width': 2.5 }));
    }
    svg.append(el('text', { x: 24, y: 22, 'font-size': 14, class: 'mono' }, `x = 0…${len - 1},  bar height = ${a}ˣ mod ${N}`));
    const lines = [];
    if (g !== 1) {
      lines.push(`gcd(${a}, ${N}) = ${g} ≠ 1 → ${a} has no order mod ${N} (E13.1 C).`, `But ${g} is already a factor: ${N} = ${g} × ${N / g}.`);
    } else {
      lines.push(`order r = ${r}   (${a}^${r} ≡ 1 mod ${N})`);
      if (r % 2) lines.push('r is odd → no midpoint power; pick another a and retry.');
      else {
        const m = powmod(a, r / 2, N);
        if (m === N - 1) lines.push(`a^(r/2) = ${a}^${r / 2} ≡ ${m} ≡ −1 → only trivial factors (E13.2 C); retry.`);
        else {
          const p = gcd(m - 1, N), q = gcd(m + 1, N);
          lines.push(`a^(r/2) = ${a}^${r / 2} ≡ ${m}`, `gcd(${m} − 1, ${N}) = ${p},  gcd(${m} + 1, ${N}) = ${q}`, p > 1 && p < N ? `→ ${N} = ${p} × ${N / p}` : '→ trivial factors; retry');
        }
      }
    }
    out.textContent = lines.join('\n');
  }
  if (svg) { $('#pt-go').addEventListener('click', drawTrack); ['#pt-a', '#pt-n'].forEach(s => $(s).addEventListener('change', drawTrack)); drawTrack(); }

  /* Grover dial */
  const gv = $('#grover');
  if (gv) {
    let r = 0;
    const P = (N, k) => Math.sin((2 * k + 1) * Math.asin(1 / Math.sqrt(N))) ** 2;
    function draw() {
      const N = +$('#gv-n').value, th = Math.asin(1 / Math.sqrt(N)), ang = (2 * r + 1) * th, p = P(N, r);
      const best = Math.round(Math.PI / (4 * th) - 0.5);
      gv.replaceChildren();
      const cx = 170, cy = 280, R = 220;
      gv.append(el('path', { d: `M${cx} ${cy} L${cx + R + 20} ${cy}`, class: 's-line', 'stroke-width': 2 }));
      gv.append(el('path', { d: `M${cx} ${cy} L${cx} ${cy - R - 20}`, class: 's-line', 'stroke-width': 2 }));
      gv.append(el('path', { d: `M${cx + R} ${cy} A${R} ${R} 0 0 0 ${cx} ${cy - R}`, fill: 'none', class: 's-line', 'stroke-dasharray': '4 5' }));
      gv.append(el('text', { x: cx + R + 24, y: cy + 5, 'font-size': 13, class: 'muted' }, 'all other items'));
      gv.append(el('text', { x: cx + 8, y: cy - R - 10, 'font-size': 13, 'font-weight': 700, style: 'fill:var(--secret)' }, 'the marked answer'));
      for (let k = 0; k < r; k++) { const a = (2 * k + 1) * th; gv.append(el('line', { x1: cx, y1: cy, x2: cx + R * Math.cos(a), y2: cy - R * Math.sin(a), class: 's-proof', 'stroke-width': 1.5, opacity: .35 })); }
      const x = cx + R * Math.cos(ang), y = cy - R * Math.sin(ang);
      gv.append(el('line', { x1: cx, y1: cy, x2: x, y2: y, class: 's-secret', 'stroke-width': 5, 'stroke-linecap': 'round' }));
      gv.append(el('circle', { cx: x, cy: y, r: 8, class: 'f-secret' }));
      gv.append(el('line', { x1: x, y1: y, x2: cx, y2: y, class: 's-public', 'stroke-width': 2, 'stroke-dasharray': '5 4' }));
      gv.append(el('text', { x: Math.max(cx + 10, x + 12), y: y - 10, 'font-size': 13, class: 'mono' }, `angle = (2r+1)θ = ${(ang * 180 / Math.PI).toFixed(1)}°`));
      // bars
      const maxR = Math.min(2 * best + 3, 40), bw = Math.min(30, 380 / (maxR + 1)), bx = 470;
      for (let k = 0; k <= maxR; k++) {
        const h = P(N, k) * 200;
        gv.append(el('rect', { x: bx + k * bw, y: 250 - h, width: bw - 3, height: h, rx: 2, fill: k === r ? 'var(--secret)' : k === best ? 'var(--public)' : 'var(--soft)', stroke: 'var(--line)' }));
        if (bw >= 18 || k % 5 === 0) gv.append(el('text', { x: bx + k * bw + bw / 2, y: 268, 'text-anchor': 'middle', 'font-size': 10, class: 'mono faint' }, k));
      }
      gv.append(el('text', { x: bx, y: 30, 'font-size': 13, class: 'muted' }, `P for r = 0…${maxR} (amber = best r = ${best})`));
      gv.append(el('text', { x: bx, y: 300, 'font-size': 13, class: 'muted' }, `classical: on average ${(N + 1) / 2} guesses`));
      $('#gv-out').textContent = `N = ${N}, θ = ${(th * 180 / Math.PI).toFixed(2)}°, r = ${r} → P = ${p.toFixed(4)}`;
    }
    $('#gv-step').addEventListener('click', () => { r = Math.min(r + 1, 40); draw(); });
    $('#gv-reset').addEventListener('click', () => { r = 0; draw(); });
    $('#gv-n').addEventListener('change', () => { r = 0; draw(); });
    draw();
  }
})();
