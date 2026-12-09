/* Chapter 07 — MAC lanes and forgery stepper */
(() => {
  'use strict';
  const { $, mod, num } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const P = 17;
  const tagOf = (aad, c, r, s) => { const h1 = mod(aad * r, P), h2 = mod((h1 + c) * r, P); return { h1, h2, tag: mod(h2 + s, P) }; };
  const box = (svg, x, y, w, h, title, lines, color, fill) => {
    svg.append(el('rect', { x, y, width: w, height: h, rx: 12, fill: fill || 'var(--surface)', stroke: `var(${color})`, 'stroke-width': 2 }));
    svg.append(el('text', { x: x + 14, y: y + 26, 'font-size': 15, 'font-weight': 700, style: `fill:var(${color})` }, title));
    lines.forEach((t, i) => svg.append(el('text', { x: x + 14, y: y + 52 + i * 22, 'font-size': 13.5, class: 'mono' }, t)));
  };

  /* sender / channel / receiver lanes */
  const lanes = $('#lanes');
  if (lanes) {
    const ids = ['#ln-r', '#ln-s', '#ln-S', '#ln-m', '#ln-aad'];
    const sent = () => {
      const r = mod(num($('#ln-r'), 2), P) || 1, s = mod(num($('#ln-s'), 4), P), S = num($('#ln-S'), 3) & 15, m = num($('#ln-m'), 2) & 15, aad = mod(num($('#ln-aad'), 1), P);
      const c = m ^ S; return { r, s, S, m, aad, c, ...tagOf(aad, c, r, s) };
    };
    const deliver = () => { const x = sent(); $('#ln-aad2').value = x.aad; $('#ln-c2').value = x.c; $('#ln-t2').value = x.tag; draw(); };
    function draw() {
      const x = sent();
      const aad2 = mod(num($('#ln-aad2'), x.aad), P), c2 = num($('#ln-c2'), x.c) & 15, t2 = mod(num($('#ln-t2'), x.tag), P);
      const rx = tagOf(aad2, c2, x.r, x.s), ok = rx.tag === t2;
      const changed = [aad2 !== x.aad && 'AAD', c2 !== x.c && 'C', t2 !== x.tag && 'tag'].filter(Boolean);
      lanes.replaceChildren();
      box(lanes, 10, 20, 270, 230, 'Sender', [`C = M ⊕ S = ${x.m} ⊕ ${x.S} = ${x.c}`, `h₁ = (0 + ${x.aad})·${x.r} mod 17 = ${x.h1}`, `h₂ = (${x.h1} + ${x.c})·${x.r} mod 17 = ${x.h2}`, `tag = (${x.h2} + ${x.s}) mod 17 = ${x.tag}`, '', `sends (AAD ${x.aad}, C ${x.c}, tag ${x.tag})`], '--secret');
      // channel
      lanes.append(el('path', { d: 'M285 135 H605', stroke: changed.length ? 'var(--attack)' : 'var(--ink)', 'stroke-width': 3, class: 'flow', fill: 'none' }));
      [['AAD', aad2, x.aad, '--proof'], ['C', c2, x.c, '--secret'], ['tag', t2, x.tag, '--proof']].forEach(([lab, v, orig, col], i) => {
        const bx = 320 + i * 92, hit = v !== orig;
        lanes.append(el('rect', { x: bx, y: 105, width: 80, height: 60, rx: 8, fill: hit ? 'var(--attack-t)' : 'var(--surface)', stroke: hit ? 'var(--attack)' : `var(${col})`, 'stroke-width': 2 }));
        lanes.append(el('text', { x: bx + 40, y: 126, 'text-anchor': 'middle', 'font-size': 12, class: 'muted' }, lab));
        lanes.append(el('text', { x: bx + 40, y: 153, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, class: 'mono', style: hit ? 'fill:var(--attack)' : '' }, v));
      });
      lanes.append(el('text', { x: 445, y: 200, 'text-anchor': 'middle', 'font-size': 13, style: `fill:var(${changed.length ? '--attack' : '--muted'})` }, changed.length ? `edited in transit: ${changed.join(', ')}` : 'public channel — untouched'));
      box(lanes, 615, 20, 275, 230, 'Receiver', [`h₁ = (0 + ${aad2})·${x.r} mod 17 = ${rx.h1}`, `h₂ = (${rx.h1} + ${c2})·${x.r} mod 17 = ${rx.h2}`, `expected tag = ${rx.tag}`, `received tag = ${t2}`, ok ? `→ accept: M = ${c2} ⊕ ${x.S} = ${c2 ^ x.S}` : '→ ⊥  (C never decrypted)'], ok ? '--ok' : '--attack', ok ? 'var(--secret-t)' : 'var(--attack-t)');
      lanes.append(el('text', { x: 450, y: 300, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, style: `fill:var(${ok ? (changed.length ? '--attack' : '--ok') : '--attack'})` },
        ok ? (changed.length ? `Accepted a modified message — the attacker matched the tag (forgery!)` : `Accepted: M = ${c2 ^ x.S}`) : `Rejected: ${rx.tag} ≠ ${t2}`));
    }
    ids.forEach(s => $(s).addEventListener('input', deliver));
    ['#ln-aad2', '#ln-c2', '#ln-t2'].forEach(s => $(s).addEventListener('input', draw));
    $('#ln-reset').addEventListener('click', deliver);
    deliver();
  }

  /* forgery stepper: same (r,s)=(2,4), AAD=1, two tagged messages */
  const fg = $('#forge');
  if (fg) {
    let step = 0;
    const r = 2, s = 4, aad = 1;
    function draw() {
      const target = num($('#fg-target'), 3) & 15;
      const t1 = tagOf(aad, 1, r, s).tag, t2 = tagOf(aad, 2, r, s).tag;
      const rr = mod(t2 - t1, P), h2 = mod((mod(aad * rr, P) + 1) * rr, P), ss = mod(t1 - h2, P);
      const forged = mod(t1 + (target - 1) * rr, P), real = tagOf(aad, target, r, s).tag;
      const lines = [
        ['Observed on the wire', `(AAD 1, C 1, tag ${t1}) and (AAD 1, C 2, tag ${t2}) — same secret (r, s)`],
        ['① tag is linear in C', 'tag = AAD·r² + C·r + s  ⇒  Δtag = ΔC·r'],
        ['② solve r', `r = (${t2} − ${t1}) / (2 − 1) mod 17 = ${rr}`],
        ['③ solve s', `h₂(C=1) = ((0+1)·${rr} + 1)·${rr} mod 17 = ${h2}  ⇒  s = ${t1} − ${h2} = ${ss}`],
        ['④ forge', `tag(C=${target}) = ${t1} + (${target} − 1)·${rr} mod 17 = ${forged}`],
        ['⑤ receiver checks', `expected ${real}, received ${forged} → ${real === forged ? 'ACCEPT the forgery' : 'reject'}`],
      ];
      fg.replaceChildren();
      lines.forEach(([a, b], i) => {
        const on = i <= step, y = 18 + i * 40;
        fg.append(el('rect', { x: 10, y, width: 880, height: 32, rx: 8, fill: on ? (i === 5 ? 'var(--attack-t)' : 'var(--surface)') : 'var(--soft)', stroke: on ? `var(${i >= 4 ? '--attack' : '--line'})` : 'var(--line)' }));
        fg.append(el('text', { x: 24, y: y + 21, 'font-size': 14, 'font-weight': 700, opacity: on ? 1 : .35 }, a));
        fg.append(el('text', { x: 220, y: y + 21, 'font-size': 14, class: 'mono', opacity: on ? 1 : .2 }, on ? b : '…'));
      });
    }
    $('#fg-next').addEventListener('click', () => { step = Math.min(5, step + 1); draw(); });
    $('#fg-reset').addEventListener('click', () => { step = 0; draw(); });
    $('#fg-target').addEventListener('input', draw);
    draw();
  }
})();
