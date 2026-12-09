/* Chapter 16 — hybrid key exchange, key-evolution timeline, Mosca bars */
(() => {
  'use strict';
  const { $ } = window.CA;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };

  /* hybrid diagram: click a secret to break it */
  const hy = $('#hybrid');
  if (hy) {
    const broken = { c: false, q: false };
    const node = (x, y, w, h, label, sub, color, key) => {
      const g = el('g');
      const isBroken = key && broken[key];
      g.append(el('rect', { x, y, width: w, height: h, rx: 12, fill: isBroken ? 'var(--attack-t)' : 'var(--surface)', stroke: isBroken ? 'var(--attack)' : `var(${color})`, 'stroke-width': 2.5 }));
      g.append(el('text', { x: x + w / 2, y: y + h / 2 - 2, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700 }, isBroken ? `✗ ${label}` : label));
      g.append(el('text', { x: x + w / 2, y: y + h / 2 + 18, 'text-anchor': 'middle', 'font-size': 12, class: 'muted' }, isBroken ? 'known to attacker' : sub));
      if (key) { g.style.cursor = 'pointer'; g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); const flip = () => { broken[key] = !broken[key]; draw(); }; g.addEventListener('click', flip); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }); }
      hy.append(g);
    };
    const arrow = (d, color) => hy.append(el('path', { d, fill: 'none', stroke: `var(${color})`, 'stroke-width': 2.5, class: 'flow' }));
    function draw() {
      hy.replaceChildren();
      node(20, 30, 200, 70, 'X25519 secret', 'Z_classical · 32 bytes', '--public', 'c');
      node(20, 190, 200, 70, 'ML-KEM-768 secret', 'Z_PQ · 32 bytes', '--secret', 'q');
      node(300, 110, 170, 70, 'KDF', 'HKDF over Z_c ∥ Z_PQ + transcript', '--proof');
      const safe = !(broken.c && broken.q);
      node(560, 110, 180, 70, safe ? 'session key ✓' : 'session key ✗', safe ? 'still secret' : 'attacker can read traffic', safe ? '--ok' : '--attack');
      arrow('M220 65 C270 65 260 135 300 135', '--public'); arrow('M220 225 C270 225 260 155 300 155', '--secret'); arrow('M470 145 H560', safe ? '--ok' : '--attack');
      hy.append(el('text', { x: 760, y: 140, 'font-size': 13, class: 'muted' }, 'attacker needs'));
      hy.append(el('text', { x: 760, y: 160, 'font-size': 13, class: 'muted' }, 'BOTH secrets'));
      $('#hy-cap').textContent = broken.c && broken.q ? 'Both broken — only now is the session key exposed.'
        : broken.c ? 'Classical part broken (e.g. by a future quantum computer): the ML-KEM secret still protects the key.'
          : broken.q ? 'ML-KEM broken (e.g. a new maths attack): X25519 still protects the key.'
            : 'Click either secret to mark it broken. The session key stays safe as long as at least one input stays secret.';
    }
    draw();
  }

  /* key-evolution timeline */
  const kt = $('#ktime');
  if (kt) {
    const N = 8;
    function draw() {
      const mode = $('#kt-mode').value, leak = +$('#kt-leak').value;
      $('#kt-lv').textContent = leak;
      kt.replaceChildren();
      const exposed = i => mode === 'det' ? i >= leak : mode === 'fs' ? i === leak : i === leak; // ratchet heals at the next DH step
      const partial = i => mode === 'ratchet' && i === leak + 1; // until the next fresh DH arrives
      for (let i = 0; i < N; i++) {
        const x = 30 + i * 108, ex = exposed(i), pa = partial(i);
        kt.append(el('rect', { x, y: 70, width: 90, height: 64, rx: 12, fill: ex ? 'var(--attack-t)' : pa ? 'var(--public-t)' : 'var(--secret-t)', stroke: ex ? 'var(--attack)' : pa ? 'var(--public)' : 'var(--secret)', 'stroke-width': i === leak ? 4 : 2 }));
        kt.append(el('text', { x: x + 45, y: 98, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, class: 'mono' }, `K${String.fromCharCode(8320 + i)}`));
        kt.append(el('text', { x: x + 45, y: 120, 'text-anchor': 'middle', 'font-size': 12, class: 'muted' }, ex ? 'readable' : pa ? 'healing…' : 'safe'));
        if (i < N - 1) {
          kt.append(el('path', { d: `M${x + 90} 102 H${x + 108}`, class: mode === 'fs' ? 's-line' : 's-ink', 'stroke-width': 2, 'stroke-dasharray': mode === 'fs' ? '4 4' : '' }));
        }
        if (mode !== 'det') kt.append(el('text', { x: x + 45, y: 55, 'text-anchor': 'middle', 'font-size': 11, class: 'mono', style: 'fill:var(--public)' }, mode === 'fs' ? 'new DH' : (i % 1 === 0 ? '+DH' : '')));
      }
      kt.append(el('text', { x: 30 + leak * 108 + 45, y: 165, 'text-anchor': 'middle', 'font-size': 13, style: 'fill:var(--attack);font-weight:700' }, '▲ stolen here'));
      const count = [...Array(N).keys()].filter(exposed).length;
      kt.append(el('text', { x: 30, y: 205, 'font-size': 14, class: 'mono' }, `${count} of ${N} sessions readable`));
      $('#kt-cap').textContent = mode === 'det'
        ? 'Deterministic chain: each key is computed from the previous one, so the stolen key unlocks it and every later session (E16.2 C). Earlier sessions stay safe because the KDF is one-way.'
        : mode === 'fs' ? 'Forward secrecy: every session runs its own ephemeral Diffie–Hellman and the keys are deleted afterwards — a stolen key opens only its own session.'
          : 'Ratchet: each step mixes the old key with a fresh DH secret. The thief reads the stolen session, may follow the chain until the next fresh DH lands, then is locked out ("post-compromise security").';
    }
    ['#kt-mode', '#kt-leak'].forEach(s => $(s).addEventListener('input', draw));
    draw();
  }

  /* Mosca bars */
  const mb = $('#moscabars');
  if (mb) {
    function draw() {
      const x = +$('#mo-x').value, y = +$('#mo-y').value, z = +$('#mo-z').value;
      $('#mo-xv').textContent = `${x} y`; $('#mo-yv').textContent = `${y} y`; $('#mo-zv').textContent = `${z} y`;
      mb.replaceChildren();
      const s = 24, ox = 150, now = 2026;
      mb.append(el('text', { x: 10, y: 57, 'font-size': 17 }, 'your side x + y'));
      mb.append(el('rect', { x: ox, y: 38, width: y * s, height: 26, rx: 5, class: 'f-public' }));
      mb.append(el('rect', { x: ox + y * s, y: 38, width: x * s, height: 26, rx: 5, class: 'f-secret' }));
      if (y) mb.append(el('text', { x: ox + y * s / 2, y: 56, 'text-anchor': 'middle', 'font-size': 12, style: 'fill:#fff' }, 'migrate'));
      if (x) mb.append(el('text', { x: ox + y * s + x * s / 2, y: 56, 'text-anchor': 'middle', 'font-size': 12, style: 'fill:#fff' }, 'data still secret'));
      mb.append(el('text', { x: 10, y: 117, 'font-size': 17 }, 'threat z'));
      mb.append(el('rect', { x: ox, y: 98, width: z * s, height: 26, rx: 5, fill: 'var(--attack-t)', stroke: 'var(--attack)' }));
      mb.append(el('line', { x1: ox + z * s, y1: 25, x2: ox + z * s, y2: 140, class: 's-attack', 'stroke-width': 3 }));
      mb.append(el('text', { x: ox + z * s + 6, y: 118, 'font-size': 12, style: 'fill:var(--attack)' }, `quantum day ≈ ${now + z} (scenario)`));
      const over = x + y - z;
      if (over > 0) mb.append(el('rect', { x: ox + z * s, y: 38, width: over * s, height: 26, rx: 0, fill: 'none', stroke: 'var(--attack)', 'stroke-width': 3, 'stroke-dasharray': '5 3' }));
      mb.append(el('text', { x: 10, y: 178, 'font-size': 19, 'font-weight': 700, class: 'mono', style: `fill:var(${over > 0 ? '--attack' : '--ok'})` },
        over > 0 ? `${x} + ${y} = ${x + y} > ${z} → ${over} year${over > 1 ? 's' : ''} of today's recorded data will be readable: act now`
          : `${x} + ${y} = ${x + y} ≤ ${z} → not triggered in this scenario`));
    }
    ['#mo-x', '#mo-y', '#mo-z'].forEach(s => $(s).addEventListener('input', draw));
    draw();
  }
})();
