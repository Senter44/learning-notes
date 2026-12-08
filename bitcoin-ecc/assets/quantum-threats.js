/* Chapter 09 widgets: Shor stripe grid, qubit-estimate dot plot, mempool race */
(() => {
  'use strict';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const byId = (id) => document.getElementById(id);
  const svgEl = (tag, attrs = {}, style = '') => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    if (style) el.setAttribute('style', style);
    return el;
  };
  const svgText = (text, attrs, style = '') => {
    const el = svgEl('text', attrs, style);
    el.textContent = text;
    return el;
  };
  const htmlEl = (tag, text = '', cls = '') => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const placeTip = (tip, card, px, py) => {
    tip.classList.add('show');
    const cardWidth = card.getBoundingClientRect().width;
    const tw = tip.offsetWidth;
    const left = px + 14 + tw > cardWidth - 8 ? px - 14 - tw : px + 14;
    tip.style.left = `${Math.max(8, left)}px`;
    tip.style.top = `${Math.max(8, py - tip.offsetHeight - 10)}px`;
  };

  /* toy curve y^2 = x^3 + 7 mod 97, G = (1, 28), group order 79 */
  const P = 97;
  const ORDER = 79;
  const mod = (a, m = P) => ((a % m) + m) % m;
  const inv = (a) => {
    let result = 1;
    let base = mod(a);
    for (let e = P - 2; e > 0; e >>= 1) {
      if (e & 1) result = (result * base) % P;
      base = (base * base) % P;
    }
    return result;
  };
  const addPoints = (p, q) => {
    if (!p) return q;
    if (!q) return p;
    const [x1, y1] = p;
    const [x2, y2] = q;
    if (x1 === x2 && mod(y1 + y2) === 0) return null;
    const slope = x1 === x2
      ? mod(3 * x1 * x1 * inv(2 * y1))
      : mod((y2 - y1) * inv(x2 - x1));
    const x3 = mod(slope * slope - x1 - x2);
    return [x3, mod(slope * (x1 - x3) - y1)];
  };
  const multiples = (() => {
    const list = [null];
    let acc = null;
    for (let d = 1; d < ORDER; d += 1) {
      acc = addPoints(acc, [1, 28]);
      list.push(acc);
    }
    return list;
  })();
  const pointText = (c) => (c === 0 ? 'O (จุดที่อนันต์)' : `(${multiples[c][0]}, ${multiples[c][1]})`);

  /* ---------- Shor stripe grid ---------- */
  function setupStripes() {
    const svg = byId('stripe-svg');
    if (!svg) return;
    const title = byId('stripe-title');
    const desc = byId('stripe-desc');
    const list = byId('stripe-list');
    const dButtons = [...document.querySelectorAll('#stripe-card [data-d]')];
    const CELL = 5;
    const yOfB = (b) => (ORDER - 1 - b) * CELL;
    const cellPath = (a, b) => `M${a * CELL} ${yOfB(b)}h${CELL}v${CELL}h-${CELL}z`;
    let d = 13;
    let sel = [18, 1];

    const shade = svgEl('g');
    const stripe = svgEl('path', {}, 'fill:var(--viz-mark)');
    const ring = svgEl('rect', { width: CELL + 3, height: CELL + 3 }, 'fill:none;stroke:var(--ink);stroke-width:1.6');
    svg.append(shade, stripe, ring);

    const drawShade = () => {
      shade.textContent = '';
      const buckets = Array.from({ length: ORDER }, () => []);
      for (let a = 0; a < ORDER; a += 1) {
        for (let b = 0; b < ORDER; b += 1) buckets[(a + d * b) % ORDER].push(cellPath(a, b));
      }
      buckets.forEach((cells, c) => {
        const opacity = (0.04 + 0.16 * (c / (ORDER - 1))).toFixed(3);
        shade.append(svgEl('path', { d: cells.join('') }, `fill:var(--viz-neutral);fill-opacity:${opacity}`));
      });
    };

    const describe = (a, b, c) => {
      desc.textContent = '';
      const parts = [
        `เลือกช่อง (a, b) = (${a}, ${b}): `,
        ['code', `f = ${a}G + ${b}·Q = (${a} + ${d}×${b})G = ${c}G = ${pointText(c)}`],
        ` ช่องสีส้มทั้ง 79 ช่องให้จุดเดียวกัน แถวละหนึ่งช่อง ขยับ b ขึ้น 1 แถว a ถอยลง ${d} ช่อง (วนรอบที่ 79) ความเอียงนี้คือ d ที่ซ่อนอยู่ · แกนนอนคือ a (0–78) แกนตั้งคือ b (b = 0 อยู่ล่างสุด)`,
      ];
      parts.forEach((part) => desc.append(Array.isArray(part) ? htmlEl(part[0], part[1]) : document.createTextNode(part)));
    };

    const render = () => {
      const [a, b] = sel;
      const c = (a + d * b) % ORDER;
      const cells = [];
      for (let row = 0; row < ORDER; row += 1) cells.push(cellPath(mod(c - d * row, ORDER), row));
      stripe.setAttribute('d', cells.join(''));
      ring.setAttribute('x', a * CELL - 1.5);
      ring.setAttribute('y', yOfB(b) - 1.5);
      title.textContent = `ตาราง a × b ของ f(a, b) = aG + bQ (Q = ${d}G)`;
      describe(a, b, c);
      list.textContent = '';
      for (let row = 0; row < 5; row += 1) {
        const ra = mod(c - d * row, ORDER);
        const sum = ra + d * row;
        const wrap = sum === c ? `${sum}` : `${sum} ≡ ${c}`;
        list.append(htmlEl('li', `(${ra}, ${row}) → ${ra} + ${d}×${row} = ${wrap}`));
      }
    };

    const cellFromPointer = (event) => {
      const box = svg.getBoundingClientRect();
      const a = Math.floor(((event.clientX - box.left) / box.width) * ORDER);
      const row = Math.floor(((event.clientY - box.top) / box.height) * ORDER);
      const clamp = (v) => Math.min(ORDER - 1, Math.max(0, v));
      return [clamp(a), clamp(ORDER - 1 - row)];
    };
    svg.addEventListener('pointerdown', (e) => { sel = cellFromPointer(e); render(); });
    svg.addEventListener('pointermove', (e) => { if (e.buttons) { sel = cellFromPointer(e); render(); } });
    svg.addEventListener('keydown', (e) => {
      const move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!move) return;
      e.preventDefault();
      sel = [mod(sel[0] + move[0], ORDER), mod(sel[1] + move[1], ORDER)];
      render();
    });
    byId('stripe-random')?.addEventListener('click', () => {
      sel = [Math.floor(Math.random() * ORDER), Math.floor(Math.random() * ORDER)];
      render();
    });
    dButtons.forEach((btn) => btn.addEventListener('click', () => {
      d = Number(btn.dataset.d);
      dButtons.forEach((other) => other.setAttribute('aria-pressed', String(other === btn)));
      drawShade();
      render();
    }));
    drawShade();
    render();
  }

  /* ---------- physical-qubit estimates (log scale dot plot) ---------- */
  const ESTIMATES = [
    { name: 'Webber et al. 2022', sub: 'ให้เสร็จใน 1 ชม.', v: 3.17e8, val: '≈ 317 ล้าน', notes: ['เวลา: 1 ชั่วโมงต่อกุญแจ', 'superconducting · error 10⁻³'] },
    { name: 'Webber et al. 2022', sub: 'ให้เสร็จใน 1 วัน', v: 1.3e7, val: '≈ 13 ล้าน', notes: ['เวลา: 1 วันต่อกุญแจ', 'superconducting · error 10⁻³'] },
    { name: 'Google Quantum AI 2026', sub: 'ไม่กี่นาที', v: 5e5, val: '< 500,000', notes: ['logical: < 1,200 หรือ < 1,450', 'superconducting · error 10⁻³'] },
    { name: 'IonQ 2026', sub: '≈ 26 วันต่อครั้ง', v: 1.94e4, val: '≈ 19,400', notes: ['logical: ≈ 1,457', 'trapped ion · อ้างจากข่าว'] },
    { name: 'Alice & Bob 2026', sub: '≈ 62 นาที', v: 2.96e4, val: '≈ 29,600', notes: ['cat qubits', 'อ้างจากข่าว'] },
  ];
  const TICK_LABELS = ['100', '1K', '10K', '100K', '1M', '10M', '100M', '1B'];

  function setupQubitChart() {
    const svg = byId('qubit-chart');
    const card = byId('qubit-chart-card');
    if (!svg || !card) return;
    const tip = byId('qubit-chart-tip');
    const W = 640;
    const X0 = 214;
    const X1 = 620;
    const TOP = 30;
    const ROW = 44;
    const bottom = TOP + ROW * ESTIMATES.length;
    const xOf = (v) => X0 + ((Math.log10(v) - 2) / 7) * (X1 - X0);

    TICK_LABELS.forEach((label, i) => {
      const x = xOf(10 ** (i + 2));
      svg.append(svgEl('line', { class: 'grid', x1: x, x2: x, y1: TOP - 6, y2: bottom }));
      svg.append(svgText(label, { x, y: bottom + 18, 'text-anchor': 'middle' }));
    });
    svg.append(svgText('physical qubits (สเกล log)', { x: X1, y: bottom + 36, 'text-anchor': 'end', class: 'th' }));
    const refX = xOf(1000);
    svg.append(svgEl('line', { x1: refX, x2: refX, y1: TOP - 14, y2: bottom }, 'stroke:var(--ink);stroke-opacity:.55;stroke-width:1.5;stroke-dasharray:4 3'));
    svg.append(svgText('ชิปใหญ่สุดวันนี้ ≈ 1,000+', { x: refX + 6, y: TOP - 16, class: 'th' }, 'fill:var(--ink)'));

    const showRow = (row, i) => {
      tip.textContent = '';
      tip.append(htmlEl('b', row.val));
      [row.name, row.sub, ...row.notes].forEach((line, k) => {
        if (k) tip.append(document.createElement('br'));
        tip.append(htmlEl('span', line));
      });
      const box = svg.getBoundingClientRect();
      const cardBox = card.getBoundingClientRect();
      const scale = box.width / W;
      placeTip(tip, card, box.left - cardBox.left + xOf(row.v) * scale, box.top - cardBox.top + (TOP + ROW * i + 10) * scale);
    };

    ESTIMATES.forEach((row, i) => {
      const cy = TOP + ROW * i + ROW / 2;
      const g = svgEl('g', { tabindex: 0, role: 'img', 'aria-label': `${row.name} ${row.sub}: ${row.val} physical qubits` });
      g.append(svgEl('rect', { x: 0, y: cy - ROW / 2, width: W, height: ROW }, 'fill:transparent'));
      g.append(svgText(row.name, { x: 0, y: cy - 3, class: 'th' }, 'fill:var(--ink);font-weight:600'));
      g.append(svgText(row.sub, { x: 0, y: cy + 14, class: 'th' }));
      const x = xOf(row.v);
      g.append(svgEl('line', { x1: X0, x2: x, y1: cy, y2: cy }, 'stroke:var(--line);stroke-width:2'));
      g.append(svgEl('circle', { cx: x, cy, r: 5.5 }, 'fill:var(--viz-mark);stroke:var(--surface);stroke-width:2'));
      const flip = x > 520;
      g.append(svgText(row.val, { x: flip ? x - 12 : x + 12, y: cy + 4, 'text-anchor': flip ? 'end' : 'start' }, 'fill:var(--ink)'));
      g.addEventListener('pointerenter', () => showRow(row, i));
      g.addEventListener('pointerdown', () => showRow(row, i));
      g.addEventListener('focus', () => showRow(row, i));
      g.addEventListener('pointerleave', () => tip.classList.remove('show'));
      g.addEventListener('blur', () => tip.classList.remove('show'));
      svg.append(g);
    });
  }

  /* ---------- mempool race: P(no block within t minutes) = e^(-t/10) ---------- */
  function setupRace() {
    const slider = byId('race-t');
    const svg = byId('race-chart');
    if (!slider || !svg) return;
    const out = byId('race-t-out');
    const pOut = byId('race-p');
    const text = byId('race-text');
    const W = 640;
    const M = { l: 48, r: 16, t: 22, b: 36 };
    const bottom = 220 - M.b;
    const T_MAX = 120;
    const xOf = (t) => M.l + (t / T_MAX) * (W - M.l - M.r);
    const yOf = (p) => bottom - p * (bottom - M.t);
    const prob = (t) => Math.exp(-t / 10);
    const pct = (p) => {
      const v = p * 100;
      if (v < 0.01) return '< 0.01%';
      if (v < 1) return `${v.toFixed(2)}%`;
      return `${v.toFixed(1)}%`;
    };

    [0, 0.25, 0.5, 0.75, 1].forEach((p) => {
      svg.append(svgEl('line', { class: 'grid', x1: M.l, x2: W - M.r, y1: yOf(p), y2: yOf(p) }));
      svg.append(svgText(`${p * 100}%`, { x: M.l - 8, y: yOf(p) + 4, 'text-anchor': 'end' }));
    });
    [0, 10, 30, 60, 90, 120].forEach((t) => svg.append(svgText(String(t), { x: xOf(t), y: bottom + 18, 'text-anchor': 'middle' })));
    svg.append(svgText('นาทีที่ใช้ถอดกุญแจ', { x: W - M.r, y: bottom + 34, 'text-anchor': 'end', class: 'th' }));
    const refX = xOf(62);
    svg.append(svgEl('line', { x1: refX, x2: refX, y1: M.t, y2: bottom }, 'stroke:var(--ink);stroke-opacity:.45;stroke-width:1;stroke-dasharray:3 3'));
    svg.append(svgText('≈ 62 นาที (Alice & Bob)', { x: refX + 5, y: M.t + 10, class: 'th' }, 'fill:var(--ink)'));

    let d = '';
    for (let t = 0; t <= T_MAX; t += 1) d += `${t ? 'L' : 'M'}${xOf(t).toFixed(1)} ${yOf(prob(t)).toFixed(1)}`;
    svg.append(svgEl('path', { d }, 'fill:none;stroke:var(--viz-mark);stroke-width:2;stroke-linejoin:round'));
    const guide = svgEl('line', { y1: M.t, y2: bottom }, 'stroke:var(--muted);stroke-width:1');
    const dot = svgEl('circle', { r: 5.5 }, 'fill:var(--viz-mark);stroke:var(--surface);stroke-width:2');
    svg.append(guide, dot);

    const render = () => {
      const t = Number(slider.value);
      const p = prob(t);
      out.textContent = `${t} นาที`;
      pOut.textContent = pct(p);
      text.textContent = `ถ้าถอดกุญแจได้ใน ${t} นาที มีโอกาสราว ${pct(p)} ที่ธุรกรรมของคุณยังไม่ถูกยืนยันลงบล็อก คนร้ายจึงมีโอกาสส่งธุรกรรมแย่งเงินได้ทัน`;
      guide.setAttribute('x1', xOf(t));
      guide.setAttribute('x2', xOf(t));
      dot.setAttribute('cx', xOf(t));
      dot.setAttribute('cy', yOf(p));
    };
    const fromPointer = (event) => {
      const box = svg.getBoundingClientRect();
      const sx = ((event.clientX - box.left) / box.width) * W;
      const t = Math.round(((sx - M.l) / (W - M.l - M.r)) * T_MAX);
      slider.value = String(Math.min(Number(slider.max), Math.max(Number(slider.min), t)));
      render();
    };
    slider.addEventListener('input', render);
    svg.addEventListener('pointerdown', fromPointer);
    svg.addEventListener('pointermove', (e) => { if (e.buttons) fromPointer(e); });
    render();
  }

  setupStripes();
  setupQubitChart();
  setupRace();
})();
