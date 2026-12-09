/* Chapter 10 — Diffie–Hellman & ECDH visuals */
(() => {
  'use strict';
  const { $, mod, inv, powmod, num } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const P = 23, G = 5;

  /* exchange lanes */
  const lanes = $('#dhlanes');
  function box(svg, x, y, w, h, color) { svg.append(el('rect', { x, y, width: w, height: h, rx: 14, fill: 'var(--surface)', stroke: `var(${color})`, 'stroke-width': 2.5 })); }
  function txt(svg, x, y, t, opts = {}) { svg.append(el('text', { x, y, 'text-anchor': opts.anchor || 'middle', 'font-size': opts.size || 15, 'font-weight': opts.bold ? 700 : 400, class: 'mono', style: opts.color ? `fill:var(${opts.color})` : '' }, t)); }
  function drawLanes() {
    const a = Math.max(1, Math.min(21, num($('#dh-a'), 3))), b = Math.max(1, Math.min(21, num($('#dh-b'), 4)));
    const mallory = $('#dh-mallory').checked, validate = $('#dh-validate').checked;
    const A = powmod(G, a, P), Breal = powmod(G, b, P), Bseen = mallory ? 1 : Breal;
    const rejected = validate && (Bseen < 2 || Bseen > P - 2);
    const Za = powmod(Bseen, a, P), Zb = powmod(A, b, P);
    lanes.replaceChildren();
    box(lanes, 10, 20, 220, 290, '--secret'); box(lanes, 670, 20, 220, 290, '--secret'); box(lanes, 340, 200, 220, 110, '--attack');
    txt(lanes, 120, 50, 'Alice', { bold: true }); txt(lanes, 780, 50, 'Bob', { bold: true }); txt(lanes, 450, 228, mallory ? 'Mallory (active)' : 'Eve (listening)', { bold: true, color: '--attack' });
    txt(lanes, 120, 85, `secret a = ${a}`, { color: '--secret' }); txt(lanes, 780, 85, `secret b = ${b}`, { color: '--secret' });
    txt(lanes, 120, 115, `A = 5^${a} mod 23 = ${A}`, { size: 14 }); txt(lanes, 780, 115, `B = 5^${b} mod 23 = ${Breal}`, { size: 14 });
    lanes.append(el('path', { d: 'M230 130 H670', class: 's-public flow', 'stroke-width': 3 }));
    txt(lanes, 450, 122, `A = ${A} →`, { color: '--public', bold: true });
    lanes.append(el('path', { d: 'M670 165 H230', class: mallory ? 's-attack flow' : 's-public flow', 'stroke-width': 3 }));
    txt(lanes, 450, 157, mallory ? `← B replaced: 1 (real B = ${Breal} dropped)` : `← B = ${Breal}`, { color: mallory ? '--attack' : '--public', bold: true });
    if (rejected) { txt(lanes, 120, 205, 'B = 1 ∉ [2, 21]', { color: '--attack', size: 14 }); txt(lanes, 120, 235, 'REJECTED ✓', { color: '--ok', bold: true, size: 18 }); txt(lanes, 120, 265, 'no key derived', { size: 13 }); }
    else { txt(lanes, 120, 205, `Z = ${Bseen}^${a} mod 23`, { size: 14 }); txt(lanes, 120, 245, `Z = ${Za}`, { bold: true, size: 24, color: mallory ? '--attack' : '--secret' }); }
    txt(lanes, 780, 205, `Z = ${A}^${b} mod 23`, { size: 14 }); txt(lanes, 780, 245, `Z = ${Zb}`, { bold: true, size: 24, color: '--secret' });
    txt(lanes, 120, 290, rejected ? '' : (Za === Zb ? 'match ✓' : 'mismatch'), { size: 13 }); txt(lanes, 780, 290, `= 5^${a * b} mod 23`, { size: 13 });
    txt(lanes, 450, 262, `sees p=23, g=5, A=${A}, B=${Bseen}`, { size: 13 });
    txt(lanes, 450, 290, mallory ? (rejected ? 'attack blocked' : `knows Alice's Z = 1 ✗`) : 'needs a discrete log', { size: 14, bold: true, color: '--attack' });
  }
  if (lanes) { ['#dh-a', '#dh-b', '#dh-mallory', '#dh-validate'].forEach(s => $(s).addEventListener('input', drawLanes)); drawLanes(); }

  /* discrete-log strip */
  const dl = $('#dlog');
  if (dl) {
    const w = 860 / 22;
    for (let x = 1; x <= 22; x++) {
      const y = powmod(G, x, P), X = 20 + (x - 1) * w, hit = y === 10;
      dl.append(el('rect', { x: X, y: 150 - y * 5.5, width: w - 6, height: y * 5.5, rx: 3, fill: hit ? 'var(--attack)' : 'var(--public)', opacity: hit ? 1 : .55 }));
      dl.append(el('text', { x: X + (w - 6) / 2, y: 142 - y * 5.5, 'text-anchor': 'middle', 'font-size': 11, class: 'mono' }, y));
      dl.append(el('text', { x: X + (w - 6) / 2, y: 170, 'text-anchor': 'middle', 'font-size': 11, class: 'mono faint' }, x));
    }
    dl.append(el('text', { x: 20, y: 188, 'font-size': 12, class: 'muted' }, 'x →   (bar height = 5^x mod 23; the red bar is the only x with 5^x = 10, namely x = 3)'));
  }

  /* curve scatter + ECDH */
  const cv = $('#curve');
  if (cv) {
    const p = 17;
    const add = (A, B) => {
      if (!A) return B; if (!B) return A;
      const [x1, y1] = A, [x2, y2] = B;
      if (x1 === x2 && mod(y1 + y2, p) === 0) return null;
      const l = (x1 === x2 && y1 === y2) ? mod((3 * x1 * x1 + 2) * inv(mod(2 * y1, p), p), p) : mod((y2 - y1) * inv(mod(x2 - x1, p), p), p);
      const x3 = mod(l * l - x1 - x2, p); return [x3, mod(l * (x1 - x3) - y1, p)];
    };
    const mults = [null]; let R = null; for (let k = 1; k <= 19; k++) { R = add(R, [5, 1]); mults.push(R); }
    const pts = []; for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y - x ** 3 - 2 * x - 2, p) === 0) pts.push([x, y]);
    const ox = 50, oy = 430, s = 23;
    const X = x => ox + x * s, Y = y => oy - y * s;
    function draw() {
      const k = +$('#ec-k').value; $('#ec-kv').textContent = k;
      const a = Math.max(1, Math.min(18, num($('#ec-a'), 3))), b = Math.max(1, Math.min(18, num($('#ec-b'), 4)));
      cv.replaceChildren();
      for (let i = 0; i < p; i++) {
        cv.append(el('line', { x1: X(i), y1: Y(0), x2: X(i), y2: Y(p - 1), class: 's-line', 'stroke-width': .6 }));
        cv.append(el('line', { x1: X(0), y1: Y(i), x2: X(p - 1), y2: Y(i), class: 's-line', 'stroke-width': .6 }));
        cv.append(el('text', { x: X(i), y: oy + 18, 'text-anchor': 'middle', 'font-size': 10, class: 'mono faint' }, i));
        cv.append(el('text', { x: ox - 10, y: Y(i) + 4, 'text-anchor': 'end', 'font-size': 10, class: 'mono faint' }, i));
      }
      pts.forEach(([x, y]) => cv.append(el('circle', { cx: X(x), cy: Y(y), r: 5, class: 'f-ink', opacity: .45 })));
      let d = '';
      for (let i = 1; i <= Math.min(k, 18); i++) { const q = mults[i]; d += (i === 1 ? 'M' : 'L') + X(q[0]) + ' ' + Y(q[1]); }
      cv.append(el('path', { d, fill: 'none', class: 's-math', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }));
      for (let i = 1; i <= Math.min(k, 18); i++) { const q = mults[i]; cv.append(el('text', { x: X(q[0]) + 8, y: Y(q[1]) - 7, 'font-size': 10, class: 'mono', style: 'fill:var(--math)' }, `${i}G`)); }
      const mark = (pt, fill, r, label) => { if (!pt) return; cv.append(el('circle', { cx: X(pt[0]), cy: Y(pt[1]), r, fill, stroke: 'var(--surface)', 'stroke-width': 2 })); };
      const Apt = mults[a], Bpt = mults[b], ab = mod(a * b, 19), Z = ab === 0 ? null : mults[ab];
      mark(Apt, 'var(--secret)', 10); mark(Bpt, 'var(--public)', 10);
      if (Z) cv.append(el('circle', { cx: X(Z[0]), cy: Y(Z[1]), r: 15, fill: 'none', stroke: 'var(--attack)', 'stroke-width': 3.5 }));
      const cur = mults[k]; if (cur) cv.append(el('circle', { cx: X(cur[0]), cy: Y(cur[1]), r: 7, fill: 'var(--math)' }));
      const fmt = q => q ? `(${q[0]}, ${q[1]})` : 'O';
      const info = [
        [`${k}G = ${fmt(cur)}`, '--math'], ['', ''],
        [`A = ${a}G = ${fmt(Apt)}`, '--secret'], [`B = ${b}G = ${fmt(Bpt)}`, '--public'], ['', ''],
        [`Alice: ${a}·B`, ''], [`Bob:   ${b}·A`, ''], [`= ${a * b}G = ${ab}G (mod 19)`, ''], [`Z = ${fmt(Z)}`, '--attack'],
      ];
      info.forEach(([t, c], i) => cv.append(el('text', { x: 500, y: 40 + i * 30, 'font-size': 17, 'font-weight': c ? 700 : 400, class: 'mono', style: c ? `fill:var(${c})` : '' }, t)));
      cv.append(el('text', { x: 500, y: 330, 'font-size': 13, class: 'muted' }, '18 affine points + O = 19 = order of G.'));
      cv.append(el('text', { x: 500, y: 352, 'font-size': 13, class: 'muted' }, 'kG wraps: 19G = O, 20G = G.'));
      cv.append(el('text', { x: 500, y: 380, 'font-size': 13, class: 'muted' }, 'Eve sees A and B; finding a from A is'));
      cv.append(el('text', { x: 500, y: 400, 'font-size': 13, class: 'muted' }, 'the elliptic-curve discrete log problem.'));
      $('#ec-cap').textContent = k === 19 ? '19G = O, the point at infinity: the cycle closes, so scalars live mod 19.' : `The dashed path is ${k} hops of "+G". Teal A = aG, amber B = bG, red ring Z = abG.`;
    }
    ['#ec-k', '#ec-a', '#ec-b'].forEach(sel => $(sel).addEventListener('input', draw));
    draw();
  }
})();
