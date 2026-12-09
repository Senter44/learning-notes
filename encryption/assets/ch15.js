/* Chapter 15 — decoding dial, polynomial conveyor, ML-KEM diagram */
(() => {
  'use strict';
  const { $, mod, num } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const Q = 17;
  const d = (t, c) => { const x = Math.abs(t - c); return Math.min(x, Q - x); };
  const decode = t => d(t, 0) === d(t, 8) ? null : (d(t, 0) < d(t, 8) ? 0 : 1);

  function dial(svg, cx, cy, R, t, label = true) {
    const pos = (v, rr = R) => { const a = v / Q * 2 * Math.PI - Math.PI / 2; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; };
    for (let v = 0; v < Q; v++) {
      const dv = decode(v), [x, y] = pos(v);
      const a0 = (v - 0.5) / Q * 2 * Math.PI - Math.PI / 2, a1 = (v + 0.5) / Q * 2 * Math.PI - Math.PI / 2;
      const p = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const [x0, y0] = p(a0, R + 14), [x1, y1] = p(a1, R + 14), [x2, y2] = p(a1, R - 14), [x3, y3] = p(a0, R - 14);
      svg.append(el('path', { d: `M${x0} ${y0} A${R + 14} ${R + 14} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${R - 14} ${R - 14} 0 0 0 ${x3} ${y3}Z`, fill: dv === null ? 'var(--attack)' : dv === 0 ? 'var(--secret-t)' : 'var(--public-t)', stroke: 'var(--surface)', 'stroke-width': 1.5 }));
      svg.append(el('text', { x, y: y + 4, 'text-anchor': 'middle', 'font-size': R > 90 ? 12 : 10, class: 'mono', style: v === 0 || v === 8 ? 'font-weight:700' : '' }, v));
    }
    const [c0x, c0y] = pos(0, R - 34), [c8x, c8y] = pos(8, R - 34);
    if (label) { svg.append(el('text', { x: c0x, y: c0y + 4, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, style: 'fill:var(--secret)' }, 'bit 0')); svg.append(el('text', { x: c8x, y: c8y + 4, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, style: 'fill:var(--public)' }, 'bit 1')); }
    if (t !== null && t !== undefined) {
      const [hx, hy] = pos(t, R - 22);
      svg.append(el('line', { x1: cx, y1: cy, x2: hx, y2: hy, class: 's-ink', 'stroke-width': 4, 'stroke-linecap': 'round' }));
      svg.append(el('circle', { cx, cy, r: 6, class: 'f-ink' }));
    }
  }

  const hero = $('#hero-dial');
  if (hero) {
    dial(hero, 150, 150, 115, 1);
    [['send 0 → aim at 0', 70, 'var(--secret)'], ['send 1 → aim at 8', 98, 'var(--public)'], ['noise moves the hand', 140, ''], ['receiver rounds to', 168, ''], ['the nearer centre', 190, '']]
      .forEach(([t, y, c]) => hero.append(el('text', { x: 290, y, 'font-size': 14, style: c ? `fill:${c};font-weight:700` : '', class: c ? '' : 'muted' }, t)));
  }

  const svg = $('#dial');
  function drawDial() {
    const m = +$('#dk-m').value, r = $('#dk-r').value.split(',').map(Number);
    const e1 = [num($('#dk-e1a'), 0), num($('#dk-e1b'), 0)], e2 = +$('#dk-e2').value;
    $('#dk-e2v').textContent = e2;
    const u = [mod(2 * r[0] + 1 * r[1] + e1[0], Q), mod(1 * r[0] + 3 * r[1] + e1[1], Q)];
    const v = mod(5 * r[0] + 6 * r[1] + e2 + 8 * m, Q);
    const su = mod(u[0] + 2 * u[1], Q), t = mod(v - su, Q);
    const noise = 1 * r[0] - 1 * r[1] + e2 - (e1[0] + 2 * e1[1]);
    const got = decode(t);
    svg.replaceChildren();
    dial(svg, 180, 170, 130, t);
    const ok = got === m;
    const lines = [
      ['u = Aᵀr + e₁', `(${u.join(', ')})`], ['v = bᵀr + e₂ + 8m', `${v}`], ['sᵀu = 1·u₁ + 2·u₂', `${su}`],
      ['t = v − sᵀu', `${t}`], ['d(t,0) / d(t,8)', `${d(t, 0)} / ${d(t, 8)}`], ['noise eᵀr + e₂ − sᵀe₁', `${noise}`]
    ];
    lines.forEach(([a, b], i) => { svg.append(el('text', { x: 380, y: 50 + i * 38, 'font-size': 14, class: 'muted' }, a)); svg.append(el('text', { x: 620, y: 50 + i * 38, 'font-size': 18, 'font-weight': 700, class: 'mono' }, b)); });
    svg.append(el('text', { x: 380, y: 300, 'font-size': 20, 'font-weight': 700, style: `fill:var(${got === null ? '--attack' : ok ? '--ok' : '--attack'})` }, got === null ? 'tie at 4 → reject' : ok ? `decoded ${got} ✓ correct` : `decoded ${got} ✗ sent ${m} — failure`));
    $('#dk-out').textContent = `Correct whenever |noise| ≤ 3. Here noise = ${noise}${Math.abs(noise) <= 3 ? ' (inside the margin)' : ' (outside the margin)'}.`;
  }
  if (svg) { ['#dk-m', '#dk-r', '#dk-e1a', '#dk-e1b', '#dk-e2'].forEach(s => $(s).addEventListener('input', drawDial)); drawDial(); }

  /* polynomial conveyor */
  const cv = $('#conveyor');
  function drawConv() {
    const a0 = num($('#pm-a0'), 1), a1 = num($('#pm-a1'), 2), b0 = num($('#pm-b0'), 2), b1 = num($('#pm-b1'), 1), wrong = $('#pm-wrong').checked;
    const c0 = a0 * b0, c1 = a0 * b1 + a1 * b0, c2 = a1 * b1;
    const r0 = mod(wrong ? c0 + c2 : c0 - c2, Q), r1 = mod(c1, Q);
    cv.replaceChildren();
    const box = (x, w, top, bottom, cls) => {
      cv.append(el('rect', { x, y: 40, width: w, height: 100, rx: 12, fill: 'var(--surface)', stroke: `var(${cls})`, 'stroke-width': 2 }));
      cv.append(el('text', { x: x + w / 2, y: 30, 'text-anchor': 'middle', 'font-size': 13, class: 'muted' }, top));
      bottom.forEach((t, i) => cv.append(el('text', { x: x + w / 2, y: 78 + i * 30, 'text-anchor': 'middle', 'font-size': 16, class: 'mono' }, t)));
    };
    box(10, 200, '1 · inputs', [`(${a0} + ${a1}x)`, `· (${b0} + ${b1}x)`], '--math');
    box(240, 230, '2 · expand', [`${c0} + ${c1}x + ${c2}x²`], '--proof');
    box(500, 180, `3 · x² → ${wrong ? '+1 ✗' : '−1'}`, [`${c0} ${wrong ? '+' : '−'} ${c2}`, `+ ${c1}x`], wrong ? '--attack' : '--secret');
    box(710, 160, '4 · mod 17', [`${r0} + ${r1}x`], wrong ? '--attack' : '--secret');
    [[210, 240], [470, 500], [680, 710]].forEach(([x1, x2]) => cv.append(el('path', { d: `M${x1 + 2} 90 L${x2 - 4} 90`, class: 's-ink flow', 'stroke-width': 2.5 })));
    cv.append(el('text', { x: 10, y: 185, 'font-size': 13, class: 'muted' }, wrong ? 'Using x² = +1 computes in a different ring (mod x² − 1) — every ML-KEM product would be wrong.' : 'Each output coefficient mixes every input coefficient; with x²⁵⁶ = −1 one product mixes 256 numbers.'));
  }
  if (cv) { ['#pm-a0', '#pm-a1', '#pm-b0', '#pm-b1', '#pm-wrong'].forEach(s => $(s).addEventListener('input', drawConv)); drawConv(); }

  /* ML-KEM block diagram */
  const dg = $('#mlkem-diagram');
  if (dg) {
    const col = [['KeyGen', 20, ['seed → A (expand)', 's, e ← small noise', 't = As + e', 'ek = (t, seed)', 'dk = s']], ['Encaps(ek)', 310, ['m ← random 32 B', '(K, coins) = G(m, H(ek))', 'u = Aᵀr + e₁', 'v = tᵀr + e₂ + ⌈q/2⌉m', 'c = Compress(u, v) → send']], ['Decaps(dk, c)', 600, ['m′ = Decode(v − sᵀu)', '(K′, coins′) = G(m′, …)', 're-encrypt → c′', 'c′ = c ? K′ : J(z, c)', 'shared key K (32 B)']]];
    const toy = new Set(['t = As + e', 'u = Aᵀr + e₁', 'v = tᵀr + e₂ + ⌈q/2⌉m', 'm′ = Decode(v − sᵀu)', 's, e ← small noise', 'dk = s']);
    col.forEach(([title, x, rows]) => {
      dg.append(el('rect', { x, y: 20, width: 260, height: 250, rx: 14, fill: 'var(--surface)', stroke: 'var(--line)', 'stroke-width': 2 }));
      dg.append(el('text', { x: x + 130, y: 48, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700 }, title));
      rows.forEach((r, i) => {
        const inToy = toy.has(r);
        dg.append(el('rect', { x: x + 12, y: 64 + i * 40, width: 236, height: 32, rx: 7, fill: inToy ? 'var(--secret-t)' : 'var(--attack-t)', stroke: inToy ? 'var(--secret)' : 'var(--attack)' }));
        dg.append(el('text', { x: x + 130, y: 85 + i * 40, 'text-anchor': 'middle', 'font-size': 13, class: 'mono' }, r));
      });
    });
    dg.append(el('path', { d: 'M282 145 L308 145', class: 's-ink', 'stroke-width': 2.5 }));
    dg.append(el('path', { d: 'M572 145 L598 145', class: 's-ink', 'stroke-width': 2.5 }));
    dg.append(el('rect', { x: 20, y: 290, width: 18, height: 18, rx: 4, fill: 'var(--secret-t)', stroke: 'var(--secret)' }));
    dg.append(el('text', { x: 46, y: 304, 'font-size': 13 }, 'computed on this page (toy)'));
    dg.append(el('rect', { x: 290, y: 290, width: 18, height: 18, rx: 4, fill: 'var(--attack-t)', stroke: 'var(--attack)' }));
    dg.append(el('text', { x: 316, y: 304, 'font-size': 13 }, 'omitted by the toy: seeds, hashing G/H/J, compression, FO re-encryption check, implicit rejection'));
  }
})();
