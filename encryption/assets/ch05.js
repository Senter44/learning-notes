/* Chapter 05 — ChaCha, ARX & stream modes */
(() => {
  'use strict';
  const { $, num } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const rotl4 = (x, r) => ((x << r) | (x >> (4 - r))) & 15;
  const b4 = x => x.toString(2).padStart(4, '0');

  /* micro-steps of the 4-bit quarter-round: [target, kind, description fn] */
  function microSteps(start, noRot) {
    const R = noRot ? (x => x) : rotl4;
    let [a, b, c, d] = start; const out = [];
    const push = (t, op) => out.push({ s: [a, b, c, d], t, op });
    const rot = [1, 2, 1, 2];
    for (let half = 0; half < 2; half++) {
      const r1 = rot[half * 2], r2 = rot[half * 2 + 1];
      const a0 = a; a = (a + b) % 16; push(0, `a ← a ⊞ b = ${a0} + ${b} = ${a0 + b}${a0 + b > 15 ? ' mod 16 = ' + a : ''}`);
      const dx = d ^ a; d = R(dx, r1); push(3, `d ← ${noRot ? '' : `rotl(`}d ⊕ a${noRot ? '' : `, ${r1})`} : ${b4(dx)} → ${b4(d)} = ${d}`);
      const c0 = c; c = (c + d) % 16; push(2, `c ← c ⊞ d = ${c0} + ${d} = ${c0 + d}${c0 + d > 15 ? ' mod 16 = ' + c : ''}`);
      const bx = b ^ c; b = R(bx, r2); push(1, `b ← ${noRot ? '' : `rotl(`}b ⊕ c${noRot ? '' : `, ${r2})`} : ${b4(bx)} → ${b4(b)} = ${b}`);
    }
    return out;
  }
  const qr4 = (s, noRot) => microSteps(s, noRot).at(-1).s;

  /* hero */
  const hero = $('#hero-arx');
  if (hero) {
    const pos = [[90, 60], [330, 60], [330, 210], [90, 210]], names = ['a', 'b', 'c', 'd'];
    const arrows = [[1, 0, '⊞', '--secret'], [0, 3, '⊕ rotl', '--math'], [3, 2, '⊞', '--secret'], [2, 1, '⊕ rotl', '--math']];
    arrows.forEach(([f, t, lab, col]) => {
      const [x1, y1] = pos[f], [x2, y2] = pos[t];
      hero.append(el('path', { d: `M${x1} ${y1} L${x2} ${y2}`, style: `stroke:var(${col})`, 'stroke-width': 3, class: 'flow', fill: 'none' }));
      hero.append(el('text', { x: (x1 + x2) / 2 + (x1 === x2 ? 14 : 0), y: (y1 + y2) / 2 + (y1 === y2 ? -10 : 5), 'text-anchor': x1 === x2 ? 'start' : 'middle', 'font-size': 14, 'font-weight': 700, class: 'mono', style: `fill:var(${col})` }, lab));
    });
    pos.forEach(([x, y], i) => { hero.append(el('circle', { cx: x, cy: y, r: 34, class: 'f-surface s-ink', 'stroke-width': 2.5 })); hero.append(el('text', { x, y: y + 9, 'text-anchor': 'middle', 'font-size': 28, 'font-weight': 700, class: 'mono' }, names[i])); });
    hero.append(el('text', { x: 210, y: 284, 'text-anchor': 'middle', 'font-size': 13, class: 'muted' }, 'add → xor → rotate, around the square'));
  }

  /* counter-mode diagram */
  const cd = $('#ctr-diagram');
  if (cd) {
    const box = (x, y, w, h, t, sub, col) => { cd.append(el('rect', { x, y, width: w, height: h, rx: 12, fill: `var(${col}-t)`, stroke: `var(${col})`, 'stroke-width': 2 })); cd.append(el('text', { x: x + w / 2, y: y + h / 2 - (sub ? 4 : -5), 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 }, t)); if (sub) cd.append(el('text', { x: x + w / 2, y: y + h / 2 + 16, 'text-anchor': 'middle', 'font-size': 12, class: 'mono muted' }, sub)); };
    [0, 1, 2].forEach(i => {
      const x = 40 + i * 290;
      box(x, 20, 230, 54, `key · nonce · counter = ${i}`, '256 + 96 + 32 bits', '--public');
      cd.append(el('path', { d: `M${x + 115} 74 v26`, class: 's-ink', 'stroke-width': 2 }));
      box(x, 100, 230, 50, 'ChaCha20 block', '20 rounds + feed-forward', '--math');
      cd.append(el('path', { d: `M${x + 115} 150 v26`, class: 's-ink', 'stroke-width': 2 }));
      box(x, 176, 230, 40, `pad block ${i} (64 bytes)`, '', '--secret');
      cd.append(el('text', { x: x + 115, y: 240, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700 }, '⊕'));
      cd.append(el('text', { x: x + 115, y: 268, 'text-anchor': 'middle', 'font-size': 13, class: 'mono muted' }, `message bytes ${i * 64}–${i * 64 + 63}`));
      cd.append(el('text', { x: x + 115, y: 292, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, class: 'mono', style: 'fill:var(--attack)' }, '= ciphertext'));
    });
  }

  /* quarter-round stepper */
  const qs = $('#qr-svg');
  if (qs) {
    let k = 0;
    const read = () => ['#qr-a', '#qr-b', '#qr-c', '#qr-d'].map(s => Math.max(0, Math.min(15, num($(s), 0))));
    function draw() {
      const start = read(), steps = microSteps(start, $('#qr-norot').checked);
      const st = k === 0 ? { s: start, t: -1, op: 'start' } : steps[k - 1];
      const prev = k <= 1 ? start : steps[k - 2].s;
      qs.replaceChildren();
      const names = ['a', 'b', 'c', 'd'];
      st.s.forEach((v, r) => {
        const y = 20 + r * 72, active = st.t === r;
        qs.append(el('text', { x: 30, y: y + 38, 'font-size': 26, 'font-weight': 700, class: 'mono', style: active ? 'fill:var(--secret)' : '' }, names[r]));
        b4(v).split('').forEach((bit, i) => {
          const x = 70 + i * 60, changed = active && b4(prev[r])[i] !== bit;
          qs.append(el('rect', { x, y, width: 52, height: 52, rx: 8, fill: bit === '1' ? (active ? 'var(--secret)' : 'var(--ink)') : 'var(--surface)', stroke: changed ? 'var(--public)' : 'var(--line)', 'stroke-width': changed ? 4 : 2 }));
          qs.append(el('text', { x: x + 26, y: y + 35, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, class: 'mono', style: bit === '1' ? 'fill:var(--paper)' : '' }, bit));
        });
        qs.append(el('text', { x: 330, y: y + 36, 'font-size': 22, class: 'mono', style: active ? 'fill:var(--secret);font-weight:700' : '' }, `= ${v}`));
      });
      qs.append(el('text', { x: 430, y: 60, 'font-size': 15, class: 'muted' }, `micro-step ${k} / 8`));
      qs.append(el('text', { x: 430, y: 92, 'font-size': 16, 'font-weight': 600, class: 'mono' }, st.op.length > 44 ? st.op.slice(0, 44) : st.op));
      if (st.op.length > 44) qs.append(el('text', { x: 430, y: 116, 'font-size': 16, 'font-weight': 600, class: 'mono' }, st.op.slice(44)));
      if (k === 8) {
        const base = qr4(start, $('#qr-norot').checked), flipped = qr4([start[0], start[1], start[2], start[3] ^ 1], $('#qr-norot').checked);
        const diff = base.reduce((n, v, i) => n + b4(v ^ flipped[i]).split('').filter(x => x === '1').length, 0);
        qs.append(el('text', { x: 430, y: 170, 'font-size': 15, class: 'muted' }, 'avalanche check: flip the last bit of d'));
        qs.append(el('text', { x: 430, y: 198, 'font-size': 16, class: 'mono' }, `(${start.join(',')}) → (${base.join(',')})`));
        qs.append(el('text', { x: 430, y: 224, 'font-size': 16, class: 'mono' }, `(${start.slice(0, 3).join(',')},${start[3] ^ 1}) → (${flipped.join(',')})`));
        qs.append(el('text', { x: 430, y: 258, 'font-size': 18, 'font-weight': 700, class: 'mono', style: 'fill:var(--attack)' }, `${diff} of 16 output bits differ`));
      }
      $('#qr-out').textContent = steps.slice(0, k).map((s, i) => `${i + 1}. ${s.op}  → (${s.s.join(',')})`).join('\n') || 'Press "Next micro-step".';
      $('#qr-prev').disabled = k === 0; $('#qr-next').disabled = k === 8;
    }
    $('#qr-next').addEventListener('click', () => { k = Math.min(8, k + 1); draw(); });
    $('#qr-prev').addEventListener('click', () => { k = Math.max(0, k - 1); draw(); });
    $('#qr-all').addEventListener('click', () => { k = 8; draw(); });
    ['#qr-a', '#qr-b', '#qr-c', '#qr-d', '#qr-norot'].forEach(s => $(s).addEventListener('input', () => { k = 0; draw(); }));
    draw();
  }

  /* nonce reuse demo with a toy 4-bit counter-mode stream */
  const nr = $('#nr-out');
  if (nr) {
    const KEY = [9, 6];
    const pad = (nonce, len) => {
      const out = [];
      for (let ctr = 0; out.length < len; ctr++) {
        const s = [KEY[0], KEY[1], nonce & 15, ctr & 15];
        let t = qr4(qr4(s, false), false).map((v, i) => (v + s[i]) % 16); // two quarter-rounds + feed-forward
        out.push((t[0] << 4) | t[1], (t[2] << 4) | t[3]);
      }
      return out.slice(0, len);
    };
    const hex = arr => arr.map(b => b.toString(16).padStart(2, '0')).join(' ');
    function draw() {
      const m1 = [...$('#nr-m1').value.slice(0, 16)].map(c => c.charCodeAt(0) & 255), m2 = [...$('#nr-m2').value.slice(0, 16)].map(c => c.charCodeAt(0) & 255);
      const len = Math.min(m1.length, m2.length), same = $('#nr-same').checked;
      const p1 = pad(3, len), p2 = pad(same ? 3 : 11, len);
      const c1 = m1.slice(0, len).map((b, i) => b ^ p1[i]), c2 = m2.slice(0, len).map((b, i) => b ^ p2[i]);
      const x = c1.map((b, i) => b ^ c2[i]), mx = m1.slice(0, len).map((b, i) => b ^ m2[i]);
      nr.textContent = [`nonce 1 = 3, nonce 2 = ${same ? 3 : 11}`, `C₁      = ${hex(c1)}`, `C₂      = ${hex(c2)}`, `C₁ ⊕ C₂ = ${hex(x)}`, `M₁ ⊕ M₂ = ${hex(mx)}`, same ? '→ identical: the pad cancelled. 00 bytes show exactly where the messages agree ("PAY ").' : '→ different nonces: C₁ ⊕ C₂ is unrelated to M₁ ⊕ M₂.'].join('\n');
    }
    ['#nr-m1', '#nr-m2', '#nr-same'].forEach(s => $(s).addEventListener('input', draw));
    draw();
  }

  /* real 32-bit quarter-round table */
  const tb = $('#qr32 tbody');
  if (tb) {
    const rotl = (x, r) => ((x << r) | (x >>> (32 - r))) >>> 0;
    let [a, b, c, d] = [0x11111111, 0x01020304, 0x9b8d6f43, 0x01234567];
    const h8 = v => v.toString(16).padStart(8, '0');
    const rows = [['start', a, b, c, d]];
    a = (a + b) >>> 0; d = rotl((d ^ a) >>> 0, 16); rows.push(['a⊞=b; d=rotl(d⊕a,16)', a, b, c, d]);
    c = (c + d) >>> 0; b = rotl((b ^ c) >>> 0, 12); rows.push(['c⊞=d; b=rotl(b⊕c,12)', a, b, c, d]);
    a = (a + b) >>> 0; d = rotl((d ^ a) >>> 0, 8); rows.push(['a⊞=b; d=rotl(d⊕a,8)', a, b, c, d]);
    c = (c + d) >>> 0; b = rotl((b ^ c) >>> 0, 7); rows.push(['c⊞=d; b=rotl(b⊕c,7)', a, b, c, d]);
    const ok = [a, b, c, d].map(h8).join(' ') === 'ea2a92f4 cb1cf8ce 4581472e 5881c4bb';
    rows.forEach(([lab, ...v], i) => { const tr = document.createElement('tr'); tr.innerHTML = `<td class="mono">${lab}</td>` + v.map(x => `<td class="mono"${i === 4 ? ' style="font-weight:700;color:var(--secret)"' : ''}>${h8(x)}</td>`).join(''); tb.append(tr); });
    const tr = document.createElement('tr'); tr.innerHTML = `<td colspan="5" class="mono">${ok ? '✓ matches RFC 8439' : '✗ mismatch'}</td>`; tb.append(tr);
  }
})();
