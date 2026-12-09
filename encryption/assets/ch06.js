/* Chapter 06 — hashes: SHA-256 avalanche, toy compression chain, birthday buckets, collision forger */
(() => {
  'use strict';
  const { $, css } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const toyH = blocks => blocks.reduce((h, m) => (3 * h + m) % 16, 0);
  const parseBlocks = s => s.split(/[,\s]+/).filter(Boolean).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 15).slice(0, 10);

  /* hero: many messages funnel into fixed-size fingerprints */
  const hero = $('#hero-hash');
  if (hero) {
    const msgs = [['"hi"', 'a 2-byte note'], ['a contract', '40 KB'], ['a movie', '4 GB']];
    msgs.forEach(([m, size], i) => {
      const y = 60 + i * 90;
      hero.append(el('rect', { x: 10, y: y - 26, width: 120, height: 52, rx: 10, class: 'f-surface s-line', 'stroke-width': 2 }));
      hero.append(el('text', { x: 70, y: y - 3, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700 }, m));
      hero.append(el('text', { x: 70, y: y + 15, 'text-anchor': 'middle', 'font-size': 11, class: 'muted' }, size));
      hero.append(el('path', { d: `M130 ${y} C180 ${y} 180 150 215 150`, fill: 'none', class: 's-proof flow', 'stroke-width': 2.5 }));
    });
    hero.append(el('rect', { x: 215, y: 115, width: 70, height: 70, rx: 12, class: 'f-proof' }));
    hero.append(el('text', { x: 250, y: 157, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700, style: 'fill:#fff' }, 'H'));
    hero.append(el('path', { d: 'M285 150h30', class: 's-proof', 'stroke-width': 3 }));
    ['ba7816bf…', '64 hex', 'always'].forEach((t, i) => hero.append(el('text', { x: 325, y: 140 + i * 20, 'font-size': i ? 12 : 15, class: i ? 'muted' : 'mono', 'font-weight': i ? 400 : 700 }, t)));
  }

  /* avalanche with real SHA-256 (WebCrypto), static fallback for "abc" → "abd"-style flip unavailable */
  const grid = $('#av-grid');
  const toBits = buf => [...new Uint8Array(buf)].flatMap(b => b.toString(2).padStart(8, '0').split('').map(Number));
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  async function avalanche() {
    const msg = $('#av-msg').value || 'abc';
    const bit = Math.max(0, Math.min(7, parseInt($('#av-bit').value, 10) || 0));
    const a = new TextEncoder().encode(msg), b = a.slice();
    b[b.length - 1] ^= (1 << bit);
    const out = $('#av-out');
    if (!(window.crypto && crypto.subtle)) { out.textContent = 'This browser blocks WebCrypto here (it needs https or localhost). Example: SHA-256("abc") = ba7816bf… and SHA-256("abd") = a52d159f… differ in 122 of 256 bits.'; return; }
    const [ha, hb] = await Promise.all([crypto.subtle.digest('SHA-256', a), crypto.subtle.digest('SHA-256', b)]);
    const A = toBits(ha), B = toBits(hb);
    grid.replaceChildren();
    const s = 17, ox = 20, oy = 20;
    let diff = 0;
    for (let i = 0; i < 256; i++) {
      const d = A[i] !== B[i]; if (d) diff++;
      const x = ox + (i % 16) * s, y = oy + Math.floor(i / 16) * s;
      grid.append(el('rect', { x, y, width: s - 2, height: s - 2, rx: 2, fill: d ? 'var(--attack)' : 'var(--soft)' }));
    }
    const tx = 330;
    grid.append(el('text', { x: tx, y: 50, 'font-size': 14, class: 'muted' }, 'message 1'));
    grid.append(el('text', { x: tx, y: 72, 'font-size': 15, class: 'mono' }, JSON.stringify(new TextDecoder().decode(a)).slice(0, 40)));
    grid.append(el('text', { x: tx, y: 108, 'font-size': 14, class: 'muted' }, `message 2 (bit ${bit} of the last byte flipped)`));
    grid.append(el('text', { x: tx, y: 130, 'font-size': 15, class: 'mono' }, JSON.stringify(new TextDecoder().decode(b)).slice(0, 40)));
    grid.append(el('text', { x: tx, y: 190, 'font-size': 40, 'font-weight': 700, class: 'mono', style: 'fill:var(--attack)' }, `${diff} / 256`));
    grid.append(el('text', { x: tx, y: 215, 'font-size': 14, class: 'muted' }, `output bits differ (${(diff / 2.56).toFixed(1)}%) — ideal ≈ 128 (50%)`));
    grid.append(el('text', { x: tx, y: 250, 'font-size': 14, class: 'muted' }, 'input bits changed: 1'));
    out.textContent = `SHA-256(m1) = ${hex(ha)}\nSHA-256(m2) = ${hex(hb)}`;
  }
  if (grid) { ['#av-msg', '#av-bit'].forEach(s => $(s).addEventListener('input', avalanche)); avalanche(); }

  /* toy compression chain */
  const chain = $('svg#chain');
  function drawChain() {
    const blocks = parseBlocks($('#ch-msg').value);
    chain.replaceChildren();
    const n = blocks.length, w = Math.min(150, 760 / Math.max(1, n + 1));
    let h = 0;
    const box = (x, label, val, cls) => {
      chain.append(el('rect', { x: x - 26, y: 100, width: 52, height: 46, rx: 10, fill: cls === 'f' ? 'var(--proof-t)' : 'var(--surface)', stroke: cls === 'f' ? 'var(--proof)' : 'var(--line)', 'stroke-width': 2 }));
      chain.append(el('text', { x, y: 129, 'text-anchor': 'middle', 'font-size': 17, 'font-weight': 700, class: 'mono' }, val));
      chain.append(el('text', { x, y: 166, 'text-anchor': 'middle', 'font-size': 12, class: 'muted' }, label));
    };
    box(40, 'h₀', 0);
    blocks.forEach((m, i) => {
      const x = 40 + (i + 1) * w, prev = h;
      h = (3 * prev + m) % 16;
      chain.append(el('path', { d: `M${x - w + 26} 123H${x - 26}`, class: 's-ink', 'stroke-width': 2 }));
      chain.append(el('rect', { x: x - 18, y: 20, width: 36, height: 30, rx: 7, fill: 'var(--secret-t)', stroke: 'var(--secret)' }));
      chain.append(el('text', { x, y: 41, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, class: 'mono' }, m));
      chain.append(el('path', { d: `M${x} 50V98`, class: 's-secret', 'stroke-width': 2 }));
      chain.append(el('text', { x: x - w / 2, y: 92, 'text-anchor': 'middle', 'font-size': 10.5, class: 'mono faint' }, `3·${prev}+${m}=${3 * prev + m}`));
      box(x, `h${String.fromCharCode(8321 + i)}${i === n - 1 ? ' = H' : ''}`, h, 'f');
    });
    chain.append(el('text', { x: 860, y: 190, 'text-anchor': 'end', 'font-size': 13, class: 'muted' }, n ? `H(${blocks.join(', ')}) = ${h}   (each step mod 16)` : 'type some blocks 0–15'));
  }
  if (chain) { $('#ch-msg').addEventListener('input', drawChain); drawChain(); }

  /* birthday buckets */
  const bk = $('#buckets');
  if (bk) {
    let room = [], hist = Array(18).fill(0), trials = 0;
    const theory = q => { let p = 1; for (let j = 0; j < q; j++) p *= 1 - j / 16; return 1 - p; };
    const firstAt = q => theory(q) - theory(q - 1);
    function draw(flash) {
      bk.replaceChildren();
      const counts = Array(16).fill(0); room.forEach(v => counts[v]++);
      const hit = counts.some(c => c > 1);
      for (let i = 0; i < 16; i++) {
        const x = 20 + i * 26;
        bk.append(el('rect', { x, y: 40, width: 22, height: 120, rx: 5, fill: 'var(--soft)', stroke: counts[i] > 1 ? 'var(--attack)' : 'var(--line)', 'stroke-width': counts[i] > 1 ? 3 : 1 }));
        for (let k = 0; k < counts[i]; k++) bk.append(el('circle', { cx: x + 11, cy: 148 - k * 22, r: 9, fill: counts[i] > 1 ? 'var(--attack)' : 'var(--proof)' }));
        bk.append(el('text', { x: x + 11, y: 178, 'text-anchor': 'middle', 'font-size': 11, class: 'mono faint' }, i.toString(16)));
      }
      bk.append(el('text', { x: 20, y: 25, 'font-size': 14, class: 'mono', style: hit ? 'fill:var(--attack);font-weight:700' : '' }, hit ? `collision after ${room.length} messages!` : `${room.length} messages, no collision yet`));
      // histogram of first-collision position vs theory
      const ox = 470, oy = 260, bw = 24, maxP = 0.2;
      bk.append(el('text', { x: ox, y: 25, 'font-size': 13, class: 'muted' }, `first collision at message q — ${trials} trials`));
      for (let q = 2; q <= 17; q++) {
        const x = ox + (q - 2) * bw, frac = trials ? hist[q] / trials : 0, hgt = Math.min(1, frac / maxP) * 200;
        bk.append(el('rect', { x, y: oy - hgt, width: bw - 4, height: hgt, class: 'f-proof', opacity: .75 }));
        bk.append(el('text', { x: x + bw / 2 - 2, y: oy + 16, 'text-anchor': 'middle', 'font-size': 10, class: 'mono faint' }, q));
      }
      let d = '';
      for (let q = 2; q <= 17; q++) { const x = ox + (q - 2) * bw + bw / 2 - 2, y = oy - Math.min(1, firstAt(q) / maxP) * 200; d += (d ? 'L' : 'M') + x + ' ' + y; }
      bk.append(el('path', { d, fill: 'none', class: 's-public', 'stroke-width': 3 }));
      bk.append(el('line', { x1: ox, y1: oy, x2: ox + 16 * bw, y2: oy, class: 's-line', 'stroke-width': 1.5 }));
      bk.append(el('text', { x: ox + 16 * bw, y: oy + 34, 'text-anchor': 'end', 'font-size': 12, class: 'muted' }, 'orange = E6.2 theory · bars = your trials'));
      if (flash) bk.append(el('text', { x: 20, y: 215, 'font-size': 13, class: 'muted' }, flash));
    }
    const rnd = () => (crypto.getRandomValues(new Uint8Array(1))[0] & 15);
    $('#bd-one').addEventListener('click', () => {
      const counts = new Set(room);
      if (room.length && counts.size < room.length) room = [];
      const v = rnd(); room.push(v);
      if (new Set(room).size < room.length) { hist[room.length]++; trials++; }
      draw();
    });
    $('#bd-run').addEventListener('click', () => {
      let sum = 0;
      for (let t = 0; t < 2000; t++) { const seen = new Set(); let q = 0; for (;;) { q++; const v = rnd(); if (seen.has(v)) break; seen.add(v); } hist[q]++; trials++; sum += q; }
      draw(`average first collision: ${(sum / 2000).toFixed(2)} messages (theory ≈ 5.7; brute force on one target would need ~16)`);
    });
    $('#bd-reset').addEventListener('click', () => { room = []; hist = Array(18).fill(0); trials = 0; draw(); });
    window.addEventListener('themechange', () => draw());
    draw();
  }

  /* forge any fingerprint by choosing the last block */
  const fo = $('#fg-out');
  function forge() {
    const pre = parseBlocks($('#fg-pre').value), t = Math.max(0, Math.min(15, parseInt($('#fg-t').value, 10) || 0));
    const hp = toyH(pre), last = ((t - 3 * hp) % 16 + 16) % 16, full = [...pre, last];
    fo.textContent = [
      `prefix ${JSON.stringify(pre)} → state after prefix h = ${hp}`,
      `want H = ${t}: last block m = (target − 3·h) mod 16 = (${t} − ${3 * hp}) mod 16 = ${last}`,
      `check: H(${full.join(', ')}) = (3·${hp} + ${last}) mod 16 = ${toyH(full)} ${toyH(full) === t ? '✓' : '✗'}`,
      `the original [1, 2] also hashes to ${toyH([1, 2])} — ${toyH(full) === toyH([1, 2]) ? 'so this is a collision with it' : 'pick target 5 to collide with it'}`
    ].join('\n');
  }
  if (fo) { ['#fg-pre', '#fg-t'].forEach(s => $(s).addEventListener('input', forge)); forge(); }
})();
