/* Chapter 12 — TLS 1.3 handshake stepper, key schedule, record nonces */
(() => {
  'use strict';
  const { $ } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };

  /* handshake stepper */
  const STEPS = [
    { from: 'c', name: 'ClientHello', sub: 'random · cipher suites · key_share (X25519MLKEM768 public)', enc: false,
      keys: ['client: ephemeral private key a'], auth: ['nothing yet — anyone could have sent this'],
      cap: 'In the clear. The client guesses the server will accept the hybrid group and sends its key share immediately — that is what saves a round trip.' },
    { from: 's', name: 'ServerHello', sub: 'random · chosen suite · key_share (server public + ML-KEM ciphertext)', enc: false,
      keys: ['both: shared secret (X25519 ∥ ML-KEM)', 'both: handshake secret = Extract(…, shared)', 'both: c hs / s hs traffic keys (label + transcript hash)'], auth: ['the two sides share keys…', '…but the client does not yet know WHO it shares them with'],
      cap: 'Still clear text. Both sides can now compute the same shared secret (ch. 10 / ch. 15) and derive handshake traffic keys with HKDF (ch. 8), bound to the transcript hash so far.' },
    { from: 's', name: 'EncryptedExtensions', sub: 'ALPN (h2/h3), server name ack …', enc: true,
      keys: ['handshake keys in use (AEAD, ch. 7)'], auth: ['encrypted, but the peer is still unauthenticated'],
      cap: 'From here on everything is encrypted with the server handshake key. Even the certificate is hidden from passive observers — new in TLS 1.3.' },
    { from: 's', name: 'Certificate', sub: 'chain: example.com ← intermediate CA ← root CA', enc: true,
      keys: ['unchanged'], auth: ['claim: "this public key belongs to example.com", vouched for by a CA signature', 'not yet shown: that THIS peer holds the private key'],
      cap: 'The client checks every signature up to a root it trusts, the name, and the dates. A certificate is public — anyone can replay it — so it proves nothing about the peer on its own.' },
    { from: 's', name: 'CertificateVerify', sub: 'Sign(server private key, transcript hash)', enc: true,
      keys: ['unchanged'], auth: ['✓ server holds example.com\'s private key', '✓ and signed THIS transcript (incl. both key shares) → no man in the middle'],
      cap: 'The signature (ch. 11 / ch. 9) covers the transcript hash, which contains both key shares. A man in the middle who swapped key shares cannot produce it.' },
    { from: 's', name: 'Finished (server)', sub: 'HMAC(s finished_key, transcript hash)  — E12.2', enc: true,
      keys: ['both: master secret → c ap / s ap traffic keys'], auth: ['✓ server confirms it saw the same transcript', '✓ server key-confirmation'],
      cap: 'A MAC over everything so far. The server can now derive the application traffic keys and could even start sending data.' },
    { from: 'c', name: 'Finished (client)', sub: 'HMAC(c finished_key, transcript hash)', enc: true,
      keys: ['handshake keys discarded; application keys active'], auth: ['✓ both sides agree on the whole transcript', '(client is anonymous unless it sends a certificate)'],
      cap: 'Handshake complete in one round trip. Ephemeral private keys are deleted — this gives forward secrecy.' },
    { from: 'c', name: 'Application data', sub: 'AEAD records · nonce = IV ⊕ seq  — E12.3', enc: true,
      keys: ['c ap / s ap traffic keys + IVs', 'seq = 0, 1, 2, … per direction'], auth: ['every record: confidential + authenticated (tag)', 'replay / reorder → wrong nonce → ⊥'],
      cap: 'HTTP requests and responses now flow inside AEAD records (AES-GCM or ChaCha20-Poly1305).' },
  ];
  const hs = $('#handshake');
  let step = 0;
  function drawHs() {
    hs.replaceChildren();
    const cx = 110, sx = 790, top = 70, gap = 48;
    [[cx, 'Client (browser)', '--secret'], [sx, 'Server', '--public']].forEach(([x, t, c]) => {
      hs.append(el('rect', { x: x - 90, y: 10, width: 180, height: 40, rx: 10, fill: `var(${c}-t)`, stroke: `var(${c})`, 'stroke-width': 2 }));
      hs.append(el('text', { x, y: 36, 'text-anchor': 'middle', 'font-weight': 700 }, t));
      hs.append(el('path', { d: `M${x} 50 V${top + gap * STEPS.length}`, class: 's-line', 'stroke-width': 2, 'stroke-dasharray': '4 5' }));
    });
    STEPS.forEach((s, i) => {
      if (i > step) return;
      const y = top + i * gap + 18, x1 = s.from === 'c' ? cx : sx, x2 = s.from === 'c' ? sx : cx, cur = i === step;
      const col = s.enc ? 'var(--secret)' : 'var(--ink)';
      hs.append(el('line', { x1, y1: y, x2: x2 + (x2 > x1 ? -8 : 8), y2: y, stroke: col, 'stroke-width': cur ? 3.5 : 2, opacity: cur ? 1 : .55 }));
      hs.append(el('path', { d: x2 > x1 ? `M${x2 - 10} ${y - 6} L${x2} ${y} L${x2 - 10} ${y + 6}z` : `M${x2 + 10} ${y - 6} L${x2} ${y} L${x2 + 10} ${y + 6}z`, fill: col, opacity: cur ? 1 : .55 }));
      hs.append(el('text', { x: 450, y: y - 7, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, opacity: cur ? 1 : .6, style: s.enc ? 'fill:var(--secret)' : '' }, (s.enc ? '🔒 ' : '') + s.name));
      if (cur) hs.append(el('text', { x: 450, y: y + 18, 'text-anchor': 'middle', 'font-size': 12, class: 'mono muted' }, s.sub));
    });
    const S = STEPS[step];
    $('#hs-count').textContent = `step ${step + 1} / ${STEPS.length}`;
    const keysSoFar = STEPS.slice(0, step + 1).flatMap(s => s.keys).filter(k => k !== 'unchanged');
    $('#hs-keys').innerHTML = keysSoFar.map((k, i) => `<div style="${i >= keysSoFar.length - STEPS[step].keys.filter(x => x !== 'unchanged').length ? 'font-weight:700' : 'opacity:.7'}">• ${k}</div>`).join('');
    $('#hs-auth').innerHTML = S.auth.map(a => `<div style="color:var(${a.startsWith('✓') ? '--ok' : '--muted'})">${a}</div>`).join('');
    $('#hs-cap').textContent = S.cap;
  }
  if (hs) {
    $('#hs-next').addEventListener('click', () => { step = Math.min(STEPS.length - 1, step + 1); drawHs(); });
    $('#hs-prev').addEventListener('click', () => { step = Math.max(0, step - 1); drawHs(); });
    $('#hs-reset').addEventListener('click', () => { step = 0; drawHs(); });
    drawHs();
  }

  /* key schedule tree */
  const kt = $('#keytree');
  if (kt) {
    const node = (x, y, w, t, sub, c) => {
      kt.append(el('rect', { x: x - w / 2, y, width: w, height: 50, rx: 10, fill: `var(${c}-t)`, stroke: `var(${c})`, 'stroke-width': 2 }));
      kt.append(el('text', { x, y: y + 22, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 14 }, t));
      kt.append(el('text', { x, y: y + 40, 'text-anchor': 'middle', 'font-size': 11.5, class: 'mono muted' }, sub));
    };
    const arrow = (x1, y1, x2, y2, label) => {
      kt.append(el('line', { x1, y1, x2, y2, class: 's-ink', 'stroke-width': 1.6 }));
      if (label) kt.append(el('text', { x: (x1 + x2) / 2 + 8, y: (y1 + y2) / 2 + 4, 'font-size': 11.5, class: 'mono', style: 'fill:var(--math)' }, label));
    };
    node(170, 10, 260, 'Early Secret', 'Extract(salt 0, PSK = 0)', '--math');
    node(170, 150, 260, 'Handshake Secret', 'Extract(derived, (EC)DHE ∥ ML-KEM)', '--public');
    node(170, 300, 260, 'Master Secret', 'Extract(derived, 0)', '--proof');
    arrow(170, 60, 170, 150, 'Derive "derived" ↓  + shared secret'); arrow(170, 200, 170, 300, 'Derive "derived" ↓');
    kt.append(el('text', { x: 300, y: 110, 'font-size': 12, class: 'muted' }, 'key exchange result enters here'));
    const side = (y, items) => items.forEach(([t, sub, c], i) => { const x = 470 + i * 215; arrow(300, y + 25, x - 100, y + 25); node(x, y, 200, t, sub, c); });
    side(150, [['c hs traffic', '"c hs traffic" + H(CH..SH)', '--secret'], ['s hs traffic', '"s hs traffic" + H(CH..SH)', '--secret']]);
    side(300, [['c ap traffic', '"c ap traffic" + H(CH..sFin)', '--secret'], ['s ap traffic', '"s ap traffic" + H(CH..sFin)', '--secret']]);
    kt.append(el('text', { x: 470, y: 240, 'font-size': 12.5, class: 'muted' }, 'each traffic secret → HKDF-Expand-Label "key", "iv", "finished"'));
    kt.append(el('text', { x: 470, y: 378, 'font-size': 12.5, class: 'muted' }, '(also: "exp master", "res master" for exporters and resumption)'));
  }

  /* record nonce experiment */
  const rs = $('#records');
  if (rs) {
    const IV = [0x1a, 0x2b, 0x3c, 0x4d, 0x5e, 0x6f, 0x70, 0x81, 0x92, 0xa3, 0xb4, 0xc5];
    let seq = 0, log = [];
    const nonce = s => { const b = [...IV]; let v = s; for (let i = 11; i >= 4 && v > 0; i--) { b[i] ^= v & 0xff; v = Math.floor(v / 256); } return b.map(x => x.toString(16).padStart(2, '0')).join(''); };
    function draw() {
      rs.replaceChildren();
      const seen = {};
      const shown = log.slice(-8);
      log.forEach(r => { seen[r.n] = (seen[r.n] || 0) + 1; });
      rs.append(el('text', { x: 10, y: 22, 'font-size': 13, 'font-weight': 700 }, 'record'));
      rs.append(el('text', { x: 100, y: 22, 'font-size': 13, 'font-weight': 700 }, 'seq'));
      rs.append(el('text', { x: 170, y: 22, 'font-size': 13, 'font-weight': 700 }, 'nonce = IV ⊕ seq'));
      shown.forEach((r, i) => {
        const y = 32 + i * 27, dup = seen[r.n] > 1;
        rs.append(el('rect', { x: 4, y, width: 892, height: 23, rx: 5, fill: dup ? 'var(--attack-t)' : (i % 2 ? 'var(--soft)' : 'var(--surface)') }));
        rs.append(el('text', { x: 10, y: y + 16, 'font-size': 13, class: 'mono' }, `#${r.k}`));
        rs.append(el('text', { x: 100, y: y + 16, 'font-size': 13, class: 'mono' }, r.s));
        rs.append(el('text', { x: 170, y: y + 16, 'font-size': 13, class: 'mono', style: dup ? 'fill:var(--attack);font-weight:700' : '' }, r.n));
        if (dup) rs.append(el('text', { x: 560, y: y + 16, 'font-size': 13, style: 'fill:var(--attack);font-weight:700' }, '⚠ nonce reused under the same key'));
      });
      if (!log.length) rs.append(el('text', { x: 10, y: 60, 'font-size': 14, class: 'muted' }, 'Press "Send record" a few times, then trigger the bug.'));
    }
    $('#rc-send').addEventListener('click', () => { log.push({ k: log.length + 1, s: seq, n: nonce(seq) }); seq++; draw(); });
    $('#rc-bug').addEventListener('click', () => { seq = 0; });
    $('#rc-clear').addEventListener('click', () => { seq = 0; log = []; draw(); });
    draw();
  }
})();
