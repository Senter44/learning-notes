/* Chapter 08 — HMAC, HKDF and password cost visuals */
(() => {
  'use strict';
  const { $, num } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  const Hs = ms => { let h = 0; return ms.map(m => (h = (3 * h + m) % 16)); };
  const T = (K, m) => { const inner = Hs([K ^ 3, ...m]).pop(); return Hs([K ^ 5, inner]).pop(); };

  /* toy hash chain: H([4, 8]) and H([2, 2]) as boxes */
  const chain = $('#toy-chain');
  if (chain) {
    const input = [2, 0, 5], states = Hs(input);
    let x = 20;
    chain.append(el('text', { x, y: 75, class: 'muted', 'font-size': 13 }, 'example H([2, 0, 5]):'));
    x = 200;
    chain.append(el('rect', { x, y: 55, width: 48, height: 36, rx: 8, class: 'f-soft s-line' })); chain.append(el('text', { x: x + 24, y: 79, 'text-anchor': 'middle', class: 'mono' }, '0'));
    input.forEach((m, i) => {
      const px = x + 60 + i * 190;
      chain.append(el('path', { d: `M${px - 10} 73 h40`, class: 's-proof', 'stroke-width': 2 }));
      chain.append(el('text', { x: px + 10, y: 115, 'text-anchor': 'middle', 'font-size': 12, class: 'mono', style: 'fill:var(--math)' }, `+m=${m}`));
      chain.append(el('text', { x: px + 82, y: 115, 'text-anchor': 'middle', 'font-size': 12, class: 'mono faint' }, `3·${i ? states[i - 1] : 0}+${m}=${3 * (i ? states[i - 1] : 0) + m}`));
      chain.append(el('rect', { x: px + 40, y: 55, width: 110, height: 36, rx: 8, fill: 'var(--proof-t)', stroke: 'var(--proof)' }));
      chain.append(el('text', { x: px + 95, y: 79, 'text-anchor': 'middle', class: 'mono', 'font-weight': 700 }, `h${i + 1} = ${states[i]}`));
    });
  }

  /* HKDF tree */
  const tree = $('#hkdf-tree');
  if (tree) {
    const node = (x, y, w, label, sub, col) => {
      tree.append(el('rect', { x: x - w / 2, y, width: w, height: 54, rx: 10, fill: `var(${col}-t)`, stroke: `var(${col})`, 'stroke-width': 2 }));
      tree.append(el('text', { x, y: y + 23, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 14 }, label));
      tree.append(el('text', { x, y: y + 43, 'text-anchor': 'middle', 'font-size': 12, class: 'mono muted' }, sub));
    };
    const line = (x1, y1, x2, y2) => tree.append(el('path', { d: `M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`, fill: 'none', class: 's-ink', 'stroke-width': 1.6 }));
    node(250, 10, 190, 'IKM (DH secret)', 'lumpy, secret', '--public');
    node(650, 10, 190, 'salt', 'public', '--math');
    node(450, 105, 230, 'Extract → PRK', 'PRK = T(salt, IKM)', '--proof');
    line(250, 64, 420, 105); line(650, 64, 480, 105);
    const leaves = [[110, 'client write key', 'info = "c ap traffic"'], [340, 'server write key', 'info = "s ap traffic"'], [570, 'resumption secret', 'info = "res master"'], [790, 'exporter secret', 'info = "exp master"']];
    leaves.forEach(([x, a, b]) => { line(450, 159, x, 240); node(x, 240, 205, a, b, '--secret'); });
    tree.append(el('text', { x: 450, y: 318, 'text-anchor': 'middle', 'font-size': 13, class: 'muted' }, 'Expand: OKM = T(PRK, info ∥ counter) — a different label gives an unrelated key'));
  }

  /* live HMAC / HKDF */
  const enc = new TextEncoder();
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const subtle = window.crypto && window.crypto.subtle;
  async function liveHmac() {
    if (!subtle) return;
    try {
      const k = $('#hm-k').value, m = $('#hm-m').value;
      const key = await subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sig = await subtle.sign('HMAC', key, enc.encode(m));
      $('#hm-out').textContent = `HMAC-SHA-256(${JSON.stringify(k)}, ${JSON.stringify(m.length > 50 ? m.slice(0, 50) + '…' : m)}) =\n${hex(sig)}`;
    } catch (e) { $('#hm-out').textContent += '\n(live computation unavailable: ' + e.message + ')'; }
  }
  async function liveHkdf() {
    if (!subtle) return;
    try {
      const ikm = new Uint8Array(22).fill(0x0b), salt = new Uint8Array([...Array(13).keys()]);
      const info = $('#hk-info').value;
      const base = await subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
      const bits = await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(info) }, base, 256);
      $('#hk-out').textContent = `PRK = 077709362c2e32df0ddc3f0dc47bba6390b6c73bb50f9c3122ec844ad7c2b3e5  (same for every label)\nOKM(info = ${JSON.stringify(info)}, 32 bytes) =\n${hex(bits)}`;
    } catch (e) { $('#hk-out').textContent += '\n(live computation unavailable: ' + e.message + ')'; }
  }
  if ($('#hm-out')) {
    ['#hm-k', '#hm-m'].forEach(s => $(s).addEventListener('input', liveHmac));
    $('#hk-info').addEventListener('input', liveHkdf);
    liveHmac(); liveHkdf();
  }

  /* password cost panel */
  const bars = $('#pwbars');
  const fmtTime = s => {
    const units = [[3.156e7 * 1e9, 'billion years'], [3.156e7 * 1e6, 'million years'], [3.156e7, 'years'], [86400, 'days'], [3600, 'hours'], [60, 'minutes'], [1, 'seconds']];
    for (const [u, n] of units) if (s >= u) return `${(s / u).toPrecision(3)} ${n}`;
    return `${s.toPrecision(2)} seconds`;
  };
  function drawPw() {
    const bits = +$('#pw-kind').value, rate = +$('#pw-hash').value, users = Math.max(1, num($('#pw-users'), 1e6)), salted = $('#pw-salt').checked;
    const per = 2 ** bits / (2 * rate);
    const all = salted ? per * users : per;
    bars.replaceChildren();
    const rows = [['fast SHA-256', 1e10], ['PBKDF2 600k', 1e6], ['bcrypt 12', 1e4], ['Argon2id 64 MiB', 1e3]];
    const maxLog = Math.log10(2 ** 79 / 2 / 1e3 * 1e6) + 1;
    rows.forEach(([label, r], i) => {
      const t = 2 ** bits / (2 * r), w = Math.max(4, (Math.log10(t) + 3) / (maxLog + 3) * 560), on = r === rate;
      const y = 14 + i * 38;
      bars.append(el('text', { x: 10, y: y + 18, 'font-size': 13, 'font-weight': on ? 700 : 400 }, label));
      bars.append(el('rect', { x: 150, y: y + 2, width: w, height: 22, rx: 6, fill: on ? 'var(--secret)' : 'var(--soft)', stroke: on ? 'var(--secret)' : 'var(--line)' }));
      bars.append(el('text', { x: 160 + w, y: y + 18, 'font-size': 13, class: 'mono' }, fmtTime(t)));
    });
    bars.append(el('text', { x: 10, y: 186, 'font-size': 14, class: 'mono' }, `one user: 2^${bits} / (2 × ${rate.toExponential(0)}/s) = ${fmtTime(per)}`));
    bars.append(el('text', { x: 10, y: 212, 'font-size': 14, class: 'mono', style: `fill:var(${salted ? '--secret' : '--attack'})` },
      salted ? `all ${users.toLocaleString()} users (salted → one attack each): ${fmtTime(all)}` : `all ${users.toLocaleString()} users (no salt → every guess tests everyone at once): ${fmtTime(all)}`));
  }
  if (bars) { ['#pw-kind', '#pw-hash', '#pw-users', '#pw-salt'].forEach(s => $(s).addEventListener('input', drawPw)); drawPw(); }

  /* same-label toggle */
  const lb = $('#lb-out');
  if (lb) {
    const draw = () => {
      const same = $('#lb-same').checked, prk = 4;
      const kc = T(prk, [3, 1]), ks = T(prk, same ? [3, 1] : [4, 1]);
      lb.textContent = `PRK = 4\nclient→server key = T(4, [3] ∥ [1]) = ${kc}\nserver→client key = T(4, [${same ? 3 : 4}] ∥ [1]) = ${ks}\n` +
        (kc === ks ? '⚠ identical keys: a message from the client can be reflected back and will decrypt and verify as if the server sent it.' : '✓ different labels → different keys (toy-sized; real HKDF outputs are 256 bits, so they never collide by accident).');
    };
    $('#lb-same').addEventListener('change', draw); draw();
  }
})();
