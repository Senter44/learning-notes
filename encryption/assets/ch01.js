/* Chapter 01 — classical ciphers visuals */
(() => {
  'use strict';
  const { $, mod } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const clean = s => s.toUpperCase().replace(/[^A-Z]/g, '');
  const shift = (s, k) => s.toUpperCase().replace(/[A-Z]/g, c => ABC[mod(ABC.indexOf(c) + k, 26)]);

  /* two-ring wheel */
  function wheel(svg, k, cx, cy, R, highlight = '') {
    svg.append(el('circle', { cx, cy, r: R, class: 'f-surface s-line', 'stroke-width': 2 }));
    svg.append(el('circle', { cx, cy, r: R * 0.72, class: 'f-soft s-line', 'stroke-width': 2 }));
    for (let i = 0; i < 26; i++) {
      const t = i / 26 * 2 * Math.PI - Math.PI / 2, on = highlight.includes(ABC[i]);
      svg.append(el('text', { x: cx + R * 0.86 * Math.cos(t), y: cy + R * 0.86 * Math.sin(t) + 5, 'text-anchor': 'middle', 'font-size': R / 9, 'font-weight': on ? 700 : 400, class: 'mono', style: on ? 'fill:var(--secret)' : '' }, ABC[i]));
      svg.append(el('text', { x: cx + R * 0.58 * Math.cos(t), y: cy + R * 0.58 * Math.sin(t) + 5, 'text-anchor': 'middle', 'font-size': R / 10, 'font-weight': on ? 700 : 400, class: 'mono', style: on ? 'fill:var(--attack)' : 'fill:var(--muted)' }, ABC[mod(i + k, 26)]));
    }
    svg.append(el('path', { d: `M${cx} ${cy - R - 6} l-7 -12 h14z`, class: 'f-public' }));
  }
  const hero = $('#hero-wheel');
  if (hero) {
    wheel(hero, 3, 140, 150, 125, 'A');
    hero.append(el('text', { x: 300, y: 120, 'font-size': 16, class: 'mono' }, 'A → D'));
    hero.append(el('text', { x: 300, y: 148, 'font-size': 16, class: 'mono' }, 'B → E'));
    hero.append(el('text', { x: 300, y: 186, 'font-size': 26, 'font-weight': 700, class: 'mono', style: 'fill:var(--secret)' }, 'k = 3'));
  }

  const wsvg = $('#wheel');
  function drawWheel() {
    const k = +$('#cw-k').value, m = $('#cw-m').value.slice(0, 24);
    $('#cw-kv').textContent = k;
    wsvg.replaceChildren();
    wheel(wsvg, k, 165, 165, 150, clean(m));
    const c = shift(m, k);
    const rows = [['plaintext', m.toUpperCase()], ['as numbers', clean(m).split('').map(ch => ABC.indexOf(ch)).join(' ')], [`+ ${k} mod 26`, clean(m).split('').map(ch => mod(ABC.indexOf(ch) + k, 26)).join(' ')], ['ciphertext', c]];
    rows.forEach(([a, b], i) => { wsvg.append(el('text', { x: 360, y: 90 + i * 52, 'font-size': 13, class: 'muted' }, a)); wsvg.append(el('text', { x: 360, y: 114 + i * 52, 'font-size': 19, 'font-weight': i === 3 ? 700 : 400, class: 'mono', style: i === 3 ? 'fill:var(--attack)' : '' }, b)); });
  }
  if (wsvg) { $('#cw-k').addEventListener('input', drawWheel); $('#cw-m').addEventListener('input', drawWheel); drawWheel(); }

  /* Vigenère strip */
  const vsvg = $('#vig');
  const palette = ['--secret', '--public', '--proof', '--math', '--attack', '--ok'];
  function drawVig() {
    const m = clean($('#vg-m').value).slice(0, 16), key = clean($('#vg-k').value).slice(0, 8) || 'A';
    vsvg.replaceChildren();
    const w = Math.min(54, 860 / Math.max(1, m.length));
    [['M', 30], ['K', 85], ['C', 165]].forEach(([l, y]) => vsvg.append(el('text', { x: 4, y: y + 25, 'font-size': 15, 'font-weight': 700, class: 'mono muted' }, l)));
    m.split('').forEach((ch, i) => {
      const kc = key[i % key.length], col = `var(${palette[(i % key.length) % palette.length]})`, x = 30 + i * w;
      const c = ABC[mod(ABC.indexOf(ch) + ABC.indexOf(kc), 26)];
      vsvg.append(el('rect', { x, y: 30, width: w - 6, height: 40, rx: 7, class: 'f-surface s-line' }));
      vsvg.append(el('text', { x: x + (w - 6) / 2, y: 57, 'text-anchor': 'middle', 'font-size': 18, class: 'mono' }, ch));
      vsvg.append(el('rect', { x, y: 85, width: w - 6, height: 40, rx: 7, fill: col, opacity: .18 }));
      vsvg.append(el('text', { x: x + (w - 6) / 2, y: 112, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, class: 'mono', style: `fill:${col}` }, kc));
      vsvg.append(el('text', { x: x + (w - 6) / 2, y: 148, 'text-anchor': 'middle', 'font-size': 10, class: 'mono faint' }, `${ABC.indexOf(ch)}+${ABC.indexOf(kc)}`));
      vsvg.append(el('rect', { x, y: 165, width: w - 6, height: 40, rx: 7, fill: col, opacity: .9 }));
      vsvg.append(el('text', { x: x + (w - 6) / 2, y: 192, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, class: 'mono', style: 'fill:#fff' }, c));
    });
  }
  if (vsvg) { ['#vg-m', '#vg-k'].forEach(s => $(s).addEventListener('input', drawVig)); drawVig(); }

  /* key-space bars (bits) */
  const ks = $('#ks-bars');
  if (ks) [['Caesar (26)', 4.7, true], ['Affine (312)', 8.3, true], ['4-digit PIN', 13.3, false], ['Vigenère, L = 5', 23.5, true], ['Substitution (26!)', 88.4, true], ['DES (1977)', 56, true], ['AES-128', 128, false], ['AES-256', 256, false]]
    .forEach(([label, bits, broken]) => { const r = document.createElement('div'); r.className = 'zoom-row'; r.innerHTML = `<span>${label}</span><span class="zoom-bar"><i style="width:${bits / 256 * 100}%;background:var(${broken ? '--attack' : '--secret'})"></i></span><span class="mono">${bits} bits</span>`; ks.append(r); });

  /* frequency analysis */
  const fsvg = $('#freq');
  if (fsvg) {
    const EN = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.095, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.074];
    const PLAIN = 'THE SECRET OF A GOOD CIPHER IS THAT THE OUTPUT SHOULD LOOK LIKE RANDOM NOISE TO ANYONE WITHOUT THE KEY BUT THIS OLD CIPHER KEEPS THE SHAPE OF THE LANGUAGE SO THE MOST COMMON LETTER IN THE MESSAGE IS STILL THE MOST COMMON LETTER AFTER ENCRYPTION AND THAT GIVES THE KEY AWAY';
    const CT = shift(PLAIN, 7);
    const letters = clean(CT), total = letters.length;
    const counts = Array(26).fill(0); for (const ch of letters) counts[ABC.indexOf(ch)]++;
    const chi = k => ABC.split('').reduce((s, _, i) => { const o = counts[mod(i + k, 26)], e = EN[i] / 100 * total; return s + (o - e) ** 2 / e; }, 0);
    function draw() {
      const k = +$('#fq-k').value; $('#fq-kv').textContent = k;
      fsvg.replaceChildren();
      const bw = 860 / 26, max = 16;
      for (let i = 0; i < 26; i++) {
        const x = 30 + i * bw, eh = EN[i] / max * 220, oh = counts[mod(i + k, 26)] / total * 100 / max * 220;
        fsvg.append(el('rect', { x, y: 250 - eh, width: bw * 0.42, height: eh, class: 'f-soft s-line' }));
        fsvg.append(el('rect', { x: x + bw * 0.44, y: 250 - oh, width: bw * 0.42, height: oh, class: 'f-secret' }));
        fsvg.append(el('text', { x: x + bw * 0.43, y: 270, 'text-anchor': 'middle', 'font-size': 13, class: 'mono' }, ABC[i]));
        fsvg.append(el('text', { x: x + bw * 0.43, y: 290, 'text-anchor': 'middle', 'font-size': 10, class: 'mono faint' }, ABC[mod(i + k, 26)]));
      }
      const score = chi(k);
      $('#fq-score').textContent = `χ² = ${score.toFixed(0)}${k === 7 ? '  ← best fit' : ''}`;
      $('#fq-out').textContent = `ciphertext: ${CT.slice(0, 120)}…\nshift back ${k}: ${shift(CT, -k).slice(0, 120)}…`;
    }
    $('#fq-k').addEventListener('input', draw);
    $('#fq-auto').addEventListener('click', () => { let best = 0; for (let k = 1; k < 26; k++) if (chi(k) < chi(best)) best = k; $('#fq-k').value = best; draw(); });
    draw();
  }
})();
