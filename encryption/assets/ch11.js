/* Chapter 11 — Schnorr signatures visuals (p = 23, q = 11, g = 2) */
(() => {
  'use strict';
  const { $, mod, inv, powmod, num } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const P = 23, Q = 11, G = 2;
  const T = (svg, x, y, t, o = {}) => svg.append(el('text', { x, y, 'text-anchor': o.anchor || 'middle', 'font-size': o.size || 15, 'font-weight': o.bold ? 700 : 400, class: 'mono', style: o.color ? `fill:var(${o.color})` : '' }, t));

  /* balance */
  const bal = $('#balance');
  let tamper = false;
  function drawBalance() {
    const x = mod(num($('#sb-x'), 3), Q) || 1, k = mod(num($('#sb-k'), 2), Q) || 1, e = mod(num($('#sb-e'), 4), Q);
    const Y = powmod(G, x, P), R = powmod(G, k, P), s = mod(k + e * x, Q);
    const ev = tamper ? mod(e + 3, Q) : e;
    const left = powmod(G, s, P), right = mod(R * powmod(Y, ev, P), P), ok = left === right;
    bal.replaceChildren();
    const tilt = ok ? 0 : (left > right ? 9 : -9);
    const cx = 450, cy = 110;
    bal.append(el('path', { d: `M${cx} ${cy} V290`, class: 's-ink', 'stroke-width': 5 }));
    bal.append(el('path', { d: `M${cx - 70} 300 h140`, class: 's-ink', 'stroke-width': 7, 'stroke-linecap': 'round' }));
    const g = el('g', { transform: `rotate(${tilt} ${cx} ${cy})` });
    g.append(el('path', { d: `M${cx - 260} ${cy} H${cx + 260}`, class: 's-ink', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    [[-260, left, '--secret', 'g^s'], [260, right, '--public', 'R·Y^e']].forEach(([dx, v, col, lab]) => {
      g.append(el('path', { d: `M${cx + dx} ${cy} L${cx + dx - 60} ${cy + 90} M${cx + dx} ${cy} L${cx + dx + 60} ${cy + 90}`, class: 's-line', 'stroke-width': 2 }));
      g.append(el('rect', { x: cx + dx - 80, y: cy + 90, width: 160, height: 70, rx: 14, fill: `var(${col}-t)`, stroke: `var(${col})`, 'stroke-width': 2.5 }));
      g.append(el('text', { x: cx + dx, y: cy + 118, 'text-anchor': 'middle', 'font-size': 14, class: 'mono' }, lab));
      g.append(el('text', { x: cx + dx, y: cy + 147, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, class: 'mono', style: `fill:var(${col})` }, v));
    });
    bal.append(g);
    bal.append(el('circle', { cx, cy, r: 9, class: 'f-ink' }));
    T(bal, 120, 30, `Y = 2^${x} = ${Y}   R = 2^${k} = ${R}`, { size: 14, anchor: 'start' });
    T(bal, 120, 55, `s = ${k} + ${e}·${x} mod 11 = ${s}`, { size: 14, anchor: 'start' });
    T(bal, 560, 30, `left: 2^${s} mod 23 = ${left}`, { size: 14, anchor: 'start', color: '--secret' });
    T(bal, 560, 55, `right: ${R}·${Y}^${ev} mod 23 = ${right}`, { size: 14, anchor: 'start', color: '--public' });
    T(bal, cx, 330, ok ? 'balanced → ACCEPT' : `${left} ≠ ${right} → REJECT${tamper ? ` (verifier used e = ${ev})` : ''}`, { bold: true, size: 18, color: ok ? '--ok' : '--attack' });
  }
  if (bal) {
    ['#sb-x', '#sb-k', '#sb-e'].forEach(s => $(s).addEventListener('input', () => { tamper = false; $('#sb-tamper').textContent = 'Tamper: verifier uses e + 3'; drawBalance(); }));
    $('#sb-tamper').addEventListener('click', () => { tamper = !tamper; $('#sb-tamper').textContent = tamper ? 'Undo tamper' : 'Tamper: verifier uses e + 3'; drawBalance(); });
    drawBalance();
  }

  /* nonce-reuse attack */
  const nr = $('#noncereuse');
  if (nr) {
    const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
    let x = 3, k1 = 2, k2 = 5;
    function draw() {
      const reuse = $('#nr-reuse').checked;
      const e1 = mod(num($('#nr-e1'), 4), Q), e2 = mod(num($('#nr-e2'), 7), Q);
      const kb = reuse ? k1 : k2, Y = powmod(G, x, P);
      const R1 = powmod(G, k1, P), R2 = powmod(G, kb, P);
      const s1 = mod(k1 + e1 * x, Q), s2 = mod(kb + e2 * x, Q);
      nr.replaceChildren();
      const card = (x0, title, R, e, s, kk) => {
        nr.append(el('rect', { x: x0, y: 20, width: 260, height: 150, rx: 14, fill: 'var(--surface)', stroke: 'var(--line)', 'stroke-width': 2 }));
        T(nr, x0 + 130, 48, title, { bold: true });
        T(nr, x0 + 130, 80, `R = ${R}`, { size: 17, color: R1 === R2 ? '--attack' : '--public', bold: true });
        T(nr, x0 + 130, 108, `e = ${e}`, { size: 16 }); T(nr, x0 + 130, 136, `s = ${s}`, { size: 16 });
        T(nr, x0 + 130, 160, `(hidden k = ${kk})`, { size: 12, color: '--muted' });
      };
      card(20, 'Signature 1', R1, e1, s1, k1); card(300, 'Signature 2', R2, e2, s2, kb);
      nr.append(el('rect', { x: 600, y: 20, width: 280, height: 150, rx: 14, fill: 'var(--attack-t)', stroke: 'var(--attack)', 'stroke-width': 2 }));
      T(nr, 740, 48, "Eve's computation", { bold: true, color: '--attack' });
      const lines = [];
      let verdict, good = false;
      if (R1 !== R2) { lines.push('R₁ ≠ R₂ → nonces differ', 'formula does not apply'); verdict = 'x stays secret ✓'; }
      else if (e1 === e2) { lines.push('same R, same e', 'e₁ − e₂ = 0: no inverse'); verdict = 'nothing to solve'; }
      else {
        const dinv = inv(mod(e1 - e2, Q), Q), xr = mod((s1 - s2) * dinv, Q);
        good = powmod(G, xr, P) === Y;
        lines.push(`(e₁−e₂)⁻¹ = ${mod(e1 - e2, Q)}⁻¹ = ${dinv}`, `x = (${s1}−${s2})·${dinv} mod 11 = ${xr}`, `check 2^${xr} = ${powmod(G, xr, P)} vs Y = ${Y}`);
        verdict = good ? `PRIVATE KEY x = ${xr} ✗` : 'check fails';
      }
      lines.forEach((t, i) => T(nr, 740, 80 + i * 24, t, { size: 13 }));
      T(nr, 450, 230, verdict, { bold: true, size: 22, color: good ? '--attack' : '--ok' });
      T(nr, 450, 262, `public key Y = 2^x mod 23 = ${Y}   (true x hidden from Eve: ${x})`, { size: 13, color: '--muted' });
      $('#nr-out').textContent = `s₁ = k + e₁x = ${k1} + ${e1}·${x} = ${k1 + e1 * x} ≡ ${s1} (mod 11)\ns₂ = k${reuse ? '' : '′'} + e₂x = ${kb} + ${e2}·${x} = ${kb + e2 * x} ≡ ${s2} (mod 11)\n${reuse ? 's₁ − s₂ = (e₁ − e₂)·x   ← k cancelled' : 'k and k′ differ, so subtracting leaves two unknowns'}`;
    }
    $('#nr-new').addEventListener('click', () => { x = rnd(1, 10); k1 = rnd(1, 10); do { k2 = rnd(1, 10); } while (k2 === k1); draw(); });
    ['#nr-reuse', '#nr-e1', '#nr-e2'].forEach(s => $(s).addEventListener('input', draw));
    draw();
  }
})();
