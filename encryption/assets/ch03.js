/* Chapter 03 — XOR, one-time pad, entropy visuals */
(() => {
  'use strict';
  const { $, css } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };

  /* bit rows shared by hero + interactive grid */
  function bitRows(svg, rows, x0, y0, cell, onKeyClick) {
    rows.forEach(([label, bits, color], r) => {
      svg.append(el('text', { x: x0 - 12, y: y0 + r * (cell + 14) + cell * 0.66, 'text-anchor': 'end', 'font-size': cell * 0.42, 'font-weight': 700, class: 'mono', style: `fill:var(${color})` }, label));
      bits.forEach((b, i) => {
        const g = el('g');
        g.append(el('rect', { x: x0 + i * (cell + 6), y: y0 + r * (cell + 14), width: cell, height: cell, rx: 8, fill: b ? `var(${color})` : 'var(--surface)', stroke: `var(${color})`, 'stroke-width': 2 }));
        g.append(el('text', { x: x0 + i * (cell + 6) + cell / 2, y: y0 + r * (cell + 14) + cell * 0.66, 'text-anchor': 'middle', 'font-size': cell * 0.5, 'font-weight': 700, class: 'mono', style: b ? 'fill:#fff' : `fill:var(${color})` }, b));
        if (onKeyClick && r === 1) { g.style.cursor = 'pointer'; g.addEventListener('click', () => onKeyClick(i)); }
        svg.append(g);
      });
    });
  }
  const xor = (a, b) => a.map((v, i) => v ^ b[i]);
  const hero = $('#hero-xor');
  if (hero) {
    const m = [1, 0, 1, 1, 0, 0, 1, 1], k = [0, 1, 1, 0, 1, 0, 1, 0], c = xor(m, k);
    const svg = hero.ownerSVGElement;
    bitRows(svg, [['M', m, '--secret'], ['K', k, '--public'], ['C', c, '--attack'], ['C⊕K', xor(c, k), '--secret']], 80, 30, 30);
  }

  const grid = $('#xorgrid');
  if (grid) {
    const m = 'HI'.split('').flatMap(ch => ch.charCodeAt(0).toString(2).padStart(8, '0').split('').map(Number));
    let k = [0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1, 1];
    let last = -1;
    const draw = () => {
      grid.replaceChildren();
      const c = xor(m, k);
      bitRows(grid, [['M', m, '--secret'], ['K', k, '--public'], ['C', c, '--attack']], 70, 20, 40, i => { k = k.map((v, j) => j === i ? v ^ 1 : v); last = i; draw(); });
      const hex = bits => [0, 8].map(o => '0x' + parseInt(bits.slice(o, o + 8).join(''), 2).toString(16).toUpperCase().padStart(2, '0')).join(' ');
      grid.append(el('text', { x: 70, y: 220, 'font-size': 15, class: 'mono' }, `M = "HI" = ${hex(m)}   K = ${hex(k)}   C = ${hex(c)}`));
      if (last >= 0) grid.append(el('rect', { x: 70 + last * 46 - 3, y: 15, width: 46, height: 172, rx: 10, fill: 'none', stroke: 'var(--ink)', 'stroke-dasharray': '5 4', 'stroke-width': 2 }));
    };
    draw();
  }

  /* two-time pad picture demo */
  const tt = $('#twotime');
  if (tt) {
    const W = 120, H = 80, ctx = tt.getContext('2d');
    const bitmap = word => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#000';
      x.font = 'bold 40px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, W / 2, H / 2 + 2);
      const d = x.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) out[i] = d[i * 4] < 128 ? 1 : 0;
      return out;
    };
    const m1 = bitmap('MEET'), m2 = bitmap('9 PM');
    const rand = () => { const a = new Uint8Array(W * H); crypto.getRandomValues(a); return a.map(v => v & 1); };
    let k1 = rand(), k2 = rand();
    function panel(bits, px, label, color) {
      const s = 2.2, img = ctx.createImageData(W, H);
      const ink = color === 'attack' ? [194, 51, 63] : color === 'secret' ? [15, 123, 116] : [27, 33, 48];
      for (let i = 0; i < W * H; i++) { const on = bits[i]; img.data.set(on ? [...ink, 255] : [255, 253, 248, 255], i * 4); }
      const off = document.createElement('canvas'); off.width = W; off.height = H; off.getContext('2d').putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(off, px, 30, W * s, H * s);
      ctx.fillStyle = css('--ink'); ctx.font = '600 22px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(label, px + W * s / 2, 24 + H * s + 50);
    }
    function draw() {
      const reuse = $('#tt-reuse').checked, kb = reuse ? k1 : k2;
      const c1 = m1.map((v, i) => v ^ k1[i]), c2 = m2.map((v, i) => v ^ kb[i]), x = c1.map((v, i) => v ^ c2[i]);
      ctx.clearRect(0, 0, tt.width, tt.height);
      panel(c1, 20, 'C₁ = "MEET" ⊕ K', 'ink'); panel(c2, 330, `C₂ = "9 PM" ⊕ ${reuse ? 'K' : 'K′'}`, 'ink');
      panel(x, 640, 'C₁ ⊕ C₂', reuse ? 'attack' : 'ink');
      ctx.fillStyle = css(reuse ? '--attack' : '--secret'); ctx.font = '700 22px Segoe UI, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(reuse ? 'key cancelled →' : 'different keys →', 950, 120); ctx.fillText(reuse ? 'both messages leak' : 'still pure noise', 950, 150);
    }
    $('#tt-new').addEventListener('click', () => { k1 = rand(); k2 = rand(); draw(); });
    $('#tt-reuse').addEventListener('change', draw);
    window.addEventListener('themechange', draw);
    draw();
  }

  /* entropy surface over the probability triangle */
  const cv = $('#entropy3d');
  if (cv) {
    const H = ps => -ps.reduce((s, p) => s + (p > 0 ? p * Math.log2(p) : 0), 0);
    // triangle corners in the floor plane
    const A = [-1.2, -0.7], B = [1.2, -0.7], C = [0, 1.38];
    const at = (p1, p2) => { const p3 = 1 - p1 - p2; return [p1 * A[0] + p2 * B[0] + p3 * C[0], p1 * A[1] + p2 * B[1] + p3 * C[1]]; };
    const Z = 1.1; // vertical scale per bit
    let sel = [0.5, 0.25];
    const readSliders = () => {
      let p1 = +$('#en-p1').value / 100, p2 = +$('#en-p2').value / 100;
      if (p1 + p2 > 1) { p2 = 1 - p1; $('#en-p2').value = Math.round(p2 * 100); }
      sel = [p1, p2];
      const h = H([p1, p2, 1 - p1 - p2]);
      $('#en-out').textContent = `p = (${p1.toFixed(2)}, ${p2.toFixed(2)}, ${(1 - p1 - p2).toFixed(2)})  →  H = ${h.toFixed(3)} bits`;
    };
    ['#en-p1', '#en-p2'].forEach(s => $(s).addEventListener('input', () => { readSliders(); view.render(); }));
    readSliders();
    const view = window.CA.orbit(cv, (ctx, project) => {
      const k = cv.width / 600, n = 18, line = css('--line'), sec = css('--secret'), ink = css('--ink'), pub = css('--public');
      const P = (p1, p2) => { const [x, y] = at(p1, p2); return project(x, H([p1, p2, 1 - p1 - p2]) * Z - 0.6, y); };
      const F = (p1, p2) => { const [x, y] = at(p1, p2); return project(x, -0.6, y); };
      // floor triangle
      ctx.strokeStyle = line; ctx.lineWidth = 2 * k; ctx.beginPath(); [[1, 0], [0, 1], [0, 0], [1, 0]].forEach(([a, b], i) => { const p = F(a, b); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }); ctx.stroke();
      // surface mesh
      for (let i = 0; i <= n; i++) {
        for (const dir of [0, 1]) {
          ctx.beginPath();
          for (let j = 0; j <= n - i; j++) { const [p1, p2] = dir ? [i / n, j / n] : [j / n, i / n]; const p = P(p1, p2); j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
          ctx.strokeStyle = sec; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4 * k; ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
      // corner labels
      ctx.fillStyle = ink; ctx.font = `600 ${15 * k}px Consolas, monospace`; ctx.textAlign = 'center';
      [[1, 0, 'p₁=1'], [0, 1, 'p₂=1'], [0, 0, 'p₃=1']].forEach(([a, b, t]) => { const p = F(a, b); ctx.fillText(t, p.x, p.y + 22 * k); });
      // peak
      const pk = P(1 / 3, 1 / 3); ctx.fillStyle = sec; ctx.beginPath(); ctx.arc(pk.x, pk.y, 6 * k, 0, 7); ctx.fill(); ctx.fillText('1.585 bits', pk.x, pk.y - 14 * k);
      // selected point + drop line
      const s = P(...sel), f = F(...sel);
      ctx.strokeStyle = pub; ctx.lineWidth = 2 * k; ctx.setLineDash([6 * k, 5 * k]); ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = pub; ctx.beginPath(); ctx.arc(s.x, s.y, 9 * k, 0, 7); ctx.fill();
    }, { scale: 0.95, pitch: 0.35 });
  }
})();
