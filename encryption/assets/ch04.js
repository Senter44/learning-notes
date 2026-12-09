/* Chapter 04 — Inside AES: real AES-128, byte arithmetic, S-box, ECB picture */
(() => {
  'use strict';
  const { $, css } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const hx = b => b.toString(16).toUpperCase().padStart(2, '0');

  /* ── AES-128 from first principles (S-box built from the field inverse, E4.1/E4.2) ── */
  const xtime = a => ((a << 1) ^ (a & 0x80 ? 0x11B : 0)) & 0xFF;
  const gmul = (a, b) => { let r = 0; while (b) { if (b & 1) r ^= a; a = xtime(a); b >>= 1; } return r; };
  const ginv = a => { if (!a) return 0; for (let x = 1; x < 256; x++) if (gmul(a, x) === 1) return x; return 0; };
  const rotl8 = (v, r) => ((v << r) | (v >> (8 - r))) & 0xFF;
  const SBOX = Array.from({ length: 256 }, (_, a) => { const v = ginv(a); return v ^ rotl8(v, 1) ^ rotl8(v, 2) ^ rotl8(v, 3) ^ rotl8(v, 4) ^ 0x63; });
  const RC = [1, 2, 4, 8, 16, 32, 64, 128, 0x1B, 0x36];
  function expandKey(key) {
    const w = []; for (let i = 0; i < 4; i++) w.push(key.slice(4 * i, 4 * i + 4));
    for (let i = 4; i < 44; i++) {
      let t = w[i - 1].slice();
      if (i % 4 === 0) { t = [t[1], t[2], t[3], t[0]].map(b => SBOX[b]); t[0] ^= RC[i / 4 - 1]; }
      w.push(w[i - 4].map((b, j) => b ^ t[j]));
    }
    return Array.from({ length: 11 }, (_, r) => w.slice(4 * r, 4 * r + 4).flat());
  }
  const MIXM = [[2, 3, 1, 1], [1, 2, 3, 1], [1, 1, 2, 3], [3, 1, 1, 2]];
  const sub = s => s.map(b => SBOX[b]);
  const shiftRows = s => s.map((_, i) => { const c = Math.floor(i / 4), r = i % 4; return s[((c + r) % 4) * 4 + r]; });
  const mixColumns = s => s.map((_, i) => { const c = Math.floor(i / 4), r = i % 4; return MIXM[r].reduce((acc, m, k) => acc ^ gmul(m, s[4 * c + k]), 0); });
  const ark = (s, k) => s.map((b, i) => b ^ k[i]);
  function trace(pt, key) {
    const ks = expandKey(key), steps = [{ label: 'Input (plaintext)', s: pt.slice(), key: null }];
    let s = ark(pt, ks[0]); steps.push({ label: 'Round 0 · AddRoundKey', s, key: ks[0] });
    for (let r = 1; r <= 10; r++) {
      s = sub(s); steps.push({ label: `Round ${r} · SubBytes`, s });
      s = shiftRows(s); steps.push({ label: `Round ${r} · ShiftRows`, s });
      if (r < 10) { s = mixColumns(s); steps.push({ label: `Round ${r} · MixColumns`, s }); }
      s = ark(s, ks[r]); steps.push({ label: `Round ${r} · AddRoundKey${r === 10 ? ' → ciphertext' : ''}`, s, key: ks[r] });
    }
    return steps;
  }
  const encryptBlock = (block, ks) => {
    let s = ark(block, ks[0]);
    for (let r = 1; r <= 10; r++) { s = shiftRows(sub(s)); if (r < 10) s = mixColumns(s); s = ark(s, ks[r]); }
    return s;
  };
  const fromHex = h => h.match(/../g).map(x => parseInt(x, 16));
  const PT = fromHex('3243f6a8885a308d313198a2e0370734'), KEY = fromHex('2b7e151628aed2a6abf7158809cf4f3c');

  /* hero: mini pipeline */
  const hero = $('#hero-aes');
  if (hero) {
    const names = ['SubBytes', 'ShiftRows', 'MixColumns', 'AddRoundKey'], cols = ['--secret', '--public', '--proof', '--math'];
    names.forEach((n, i) => {
      const x = 14 + i * 106, y = 70;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const on = (i === 0) || (i === 1 && c === (r ? (4 - r) % 4 : 0)) || (i === 2 && c === 1) || (i === 3);
        hero.append(el('rect', { x: x + c * 21, y: y + r * 21, width: 18, height: 18, rx: 3, fill: on ? `var(${cols[i]})` : 'var(--soft)', opacity: on ? 0.85 : 1 }));
      }
      hero.append(el('text', { x: x + 40, y: 190, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, class: 'mono', style: `fill:var(${cols[i]})` }, n));
      if (i < 3) hero.append(el('path', { d: `M${x + 88} ${y + 42} h12`, class: 's-ink', 'stroke-width': 2 }));
    });
    hero.append(el('text', { x: 220, y: 40, 'text-anchor': 'middle', 'font-size': 15, class: 'mono muted' }, 'one round · repeat ×10'));
    hero.append(el('path', { d: 'M400 120 C 430 120, 430 240, 220 240 C 20 240, 0 120, 14 110', fill: 'none', class: 's-line flow', 'stroke-width': 2 }));
    hero.append(el('text', { x: 220, y: 268, 'text-anchor': 'middle', 'font-size': 13, class: 'muted' }, 'round key changes every lap'));
  }

  /* main stepper */
  const grid = $('#aes-grid');
  if (grid) {
    const pt2 = PT.slice(); pt2[0] ^= 1;
    const A = trace(PT, KEY), B = trace(pt2, KEY);
    let i = 0;
    const bitsDiff = (x, y) => x.reduce((n, b, k) => { let v = b ^ y[k], c = 0; while (v) { c += v & 1; v >>= 1; } return n + c; }, 0);
    function board(s, prev, other, ox, title, color) {
      grid.append(el('text', { x: ox, y: 30, 'font-size': 15, 'font-weight': 700 }, title));
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const k = 4 * c + r, x = ox + c * 82, y = 48 + r * 66;
        const changed = prev && prev[k] !== s[k], differs = other && other[k] !== s[k];
        grid.append(el('rect', { x, y, width: 74, height: 58, rx: 9, fill: differs ? 'var(--attack-t)' : changed ? `var(${color}-t)` : 'var(--surface)', stroke: differs ? 'var(--attack)' : changed ? `var(${color})` : 'var(--line)', 'stroke-width': 2 }));
        grid.append(el('text', { x: x + 37, y: y + 37, 'text-anchor': 'middle', 'font-size': 21, 'font-weight': 600, class: 'mono', style: differs ? 'fill:var(--attack)' : '' }, hx(s[k])));
      }
    }
    function draw() {
      const cmp = $('#aes-flip').checked, st = A[i], prev = i ? A[i - 1].s : null;
      grid.replaceChildren();
      board(st.s, prev, cmp ? B[i].s : null, 20, `State · ${st.label}`, '--secret');
      if (cmp) {
        board(B[i].s, i ? B[i - 1].s : null, st.s, 500, 'Same key, plaintext bit 0 flipped', '--secret');
        const d = bitsDiff(st.s, B[i].s);
        grid.append(el('rect', { x: 500, y: 322, width: 320 * d / 128, height: 14, rx: 7, class: 'f-attack' }));
        grid.append(el('rect', { x: 500, y: 322, width: 320, height: 14, rx: 7, fill: 'none', class: 's-line' }));
        grid.append(el('text', { x: 20, y: 334, 'font-size': 16, 'font-weight': 700, class: 'mono', style: 'fill:var(--attack)' }, `${d} of 128 bits differ`));
      } else if (st.key) {
        board(st.key, null, null, 500, 'Round key (XORed in)', '--math');
      } else {
        const notes = { SubBytes: ['every byte → S-box(byte)', 'e.g. 19 → D4 (see table below)', 'only non-linear step'], ShiftRows: ['row 0 stays · row 1 ← 1', 'row 2 ← 2 · row 3 ← 3', 'bytes change columns'], MixColumns: ['each column × the MDS matrix', 'one byte in → 4 bytes out', 'skipped in round 10'] };
        const kind = Object.keys(notes).find(n => st.label.includes(n));
        (kind ? notes[kind] : ['16 bytes, filled column by column:', '32 43 F6 A8 → first column', 'key 2B 7E 15 16 …']).forEach((t, k) => grid.append(el('text', { x: 510, y: 110 + k * 34, 'font-size': 17, class: k ? 'mono muted' : 'mono' }, t)));
      }
      $('#aes-out').textContent = `step ${i} / ${A.length - 1}: ${st.label}\nstate = ${st.s.map(hx).join(' ')}` + (i === A.length - 1 ? '\n✓ matches FIPS-197 Appendix B ciphertext 39 25 84 1D 02 DC 09 FB DC 11 85 97 19 6A 0B 32' : '');
      $('#aes-prev').disabled = i === 0; $('#aes-next').disabled = i === A.length - 1;
    }
    $('#aes-next').addEventListener('click', () => { i = Math.min(A.length - 1, i + 1); draw(); });
    $('#aes-prev').addEventListener('click', () => { i = Math.max(0, i - 1); draw(); });
    $('#aes-reset').addEventListener('click', () => { i = 0; draw(); });
    $('#aes-flip').addEventListener('change', draw);
    draw();
  }

  /* xtime bits */
  const xs = $('#xtime');
  if (xs) {
    function draw() {
      const raw = parseInt($('#xt-in').value, 16), a = Number.isFinite(raw) ? raw & 0xFF : 0x83, bug = $('#xt-noreduce').checked;
      xs.replaceChildren();
      const row = (label, bits, y, color, note) => {
        xs.append(el('text', { x: 120, y: y + 28, 'text-anchor': 'end', 'font-size': 14, class: 'mono muted' }, label));
        bits.forEach((b, k) => {
          const x = 140 + k * 58;
          if (b === null) return;
          xs.append(el('rect', { x, y, width: 50, height: 42, rx: 7, fill: b ? `var(${color})` : 'var(--surface)', stroke: `var(${color})`, 'stroke-width': 2 }));
          xs.append(el('text', { x: x + 25, y: y + 28, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, class: 'mono', style: b ? 'fill:#fff' : `fill:var(${color})` }, b));
        });
        if (note) xs.append(el('text', { x: 680, y: y + 28, 'font-size': 15, class: 'mono' }, note));
      };
      const bits9 = v => Array.from({ length: 9 }, (_, k) => (v >> (8 - k)) & 1);
      const shifted = a << 1, over = shifted & 0x100;
      row('a', [null, ...bits9(a).slice(1)], 10, '--secret', `= ${hx(a)}`);
      row('a ≪ 1', bits9(shifted), 66, over ? '--attack' : '--public', `= ${shifted.toString(16).toUpperCase()}${over ? '  (9 bits!)' : ''}`);
      if (over && !bug) {
        row('⊕ 11B', bits9(0x11B), 122, '--math', '');
        row('result', bits9(shifted ^ 0x11B), 178, '--secret', `= ${hx((shifted ^ 0x11B) & 0xFF)} ✓`);
      } else if (over && bug) {
        row('drop bit', [null, ...bits9(shifted & 0xFF).slice(1)], 122, '--attack', `= ${hx(shifted & 0xFF)} ✗ wrong`);
        xs.append(el('text', { x: 140, y: 215, 'font-size': 14, class: 'muted' }, `Correct answer is ${hx(xtime(a))}. Without the fold, ${hx(a)} and ${hx(a & 0x7F)} would give the same output.`));
      } else {
        row('result', [null, ...bits9(shifted).slice(1)], 122, '--secret', `= ${hx(shifted)} (no fold needed)`);
      }
    }
    ['#xt-in', '#xt-noreduce'].forEach(s => $(s).addEventListener('input', draw));
    draw();
  }

  /* S-box table */
  const sb = $('#sbox');
  if (sb) {
    const cell = 26, ox = 60, oy = 36;
    for (let i = 0; i < 16; i++) {
      sb.append(el('text', { x: ox + i * cell + cell / 2, y: oy - 10, 'text-anchor': 'middle', 'font-size': 11, class: 'mono muted' }, i.toString(16).toUpperCase()));
      sb.append(el('text', { x: ox - 10, y: oy + i * cell + 17, 'text-anchor': 'end', 'font-size': 11, class: 'mono muted' }, i.toString(16).toUpperCase()));
    }
    const out = $('#sbox-out');
    const explain = a => {
      const v = ginv(a), r = [1, 2, 3, 4].map(k => rotl8(v, k));
      out.textContent = `S(${hx(a)}):\n  inverse v = ${hx(v)}${a ? `   (check ${hx(a)}·${hx(v)} = ${hx(gmul(a, v))})` : '   (00 ↦ 00 by convention)'}\n  rotl(v,1..4) = ${r.map(hx).join(' ')}\n  ${hx(v)} ⊕ ${r.map(hx).join(' ⊕ ')} ⊕ 63 = ${hx(SBOX[a])}`;
    };
    for (let a = 0; a < 256; a++) {
      const r = a >> 4, c = a & 15, v = SBOX[a];
      const g = el('g', { tabindex: 0, role: 'button', 'aria-label': `S of ${hx(a)} is ${hx(v)}` });
      g.append(el('rect', { x: ox + c * cell, y: oy + r * cell, width: cell - 2, height: cell - 2, rx: 3, fill: `hsl(${v / 256 * 300} 55% ${document.documentElement.dataset.theme === 'dark' ? 38 : 70}%)` }));
      g.append(el('text', { x: ox + c * cell + cell / 2 - 1, y: oy + r * cell + 16, 'text-anchor': 'middle', 'font-size': 10, class: 'mono' }, hx(v)));
      g.style.cursor = 'pointer';
      ['click', 'mouseenter', 'focus'].forEach(ev => g.addEventListener(ev, () => explain(a)));
      sb.append(g);
    }
    sb.append(el('text', { x: 500, y: 70, 'font-size': 15, 'font-weight': 700 }, 'Read it like a map'));
    ['row 1, column 9 = S(19) = D4', '(first byte of round 1 above)', '', 'S(00) = 63 · S(01) = 7C · S(02) = 77', '', 'No byte maps to itself,', 'and no byte maps to its', 'bitwise complement.'].forEach((t, k) => sb.append(el('text', { x: 500, y: 100 + k * 24, 'font-size': 14, class: 'mono muted' }, t)));
    explain(0x19);
  }

  /* ECB vs CTR picture */
  const cv = $('#ecb');
  if (cv) {
    const ctx = cv.getContext('2d'), W = 128, H = 96;
    const img = new Uint8Array(W * H);
    // draw a padlock with three flat tones
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let v = 20; // background
      const inBody = x >= 32 && x < 96 && y >= 44 && y < 88;
      const dx = x - 64, dy = y - 44, rr = Math.hypot(dx, dy);
      const inShackle = y < 48 && rr >= 18 && rr <= 28 && y >= 8;
      const inHole = Math.hypot(x - 64, y - 62) < 6 || (x >= 61 && x < 67 && y >= 62 && y < 76);
      if (inShackle) v = 140; if (inBody) v = 200; if (inBody && inHole) v = 20;
      img[y * W + x] = v;
    }
    const tone = v => v === 20 ? [245, 241, 230] : v === 140 ? [120, 128, 140] : [176, 106, 0];
    const color = b => { const h = b / 256 * 360; const c = 0.55, x = c * (1 - Math.abs((h / 60) % 2 - 1)); const [r, g, bb] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [r, g, bb].map(t => Math.round((t + 0.25) * 255)); };
    let key;
    const newKey = () => { key = Array.from(crypto.getRandomValues(new Uint8Array(16))); draw(); };
    function paint(bytes, px, label, mapper) {
      const id = ctx.createImageData(W, H);
      bytes.forEach((b, i) => { id.data.set([...mapper(b), 255], i * 4); });
      const off = document.createElement('canvas'); off.width = W; off.height = H; off.getContext('2d').putImageData(id, 0, 0);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(off, px, 10, W * 3, H * 3);
      ctx.fillStyle = css('--ink'); ctx.font = '600 20px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(label, px + W * 1.5, H * 3 + 34);
    }
    function draw() {
      const ks = expandKey(key), ecb = new Uint8Array(W * H), ctr = new Uint8Array(W * H);
      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(12)));
      for (let b = 0; b < W * H / 16; b++) {
        const block = Array.from(img.slice(b * 16, b * 16 + 16));
        ecb.set(encryptBlock(block, ks), b * 16);
        const ctrBlock = [...nonce, (b >>> 24) & 255, (b >>> 16) & 255, (b >>> 8) & 255, b & 255];
        const pad = encryptBlock(ctrBlock, ks);
        ctr.set(block.map((v, k) => v ^ pad[k]), b * 16);
      }
      ctx.clearRect(0, 0, cv.width, cv.height);
      paint(img, 20, 'plaintext picture', tone);
      paint(ecb, 436, 'AES-ECB: the lock leaks', color);
      paint(ctr, 852, 'AES-CTR: noise', color);
    }
    $('#ecb-key').addEventListener('click', newKey);
    window.addEventListener('themechange', draw);
    newKey();
  }
})();
