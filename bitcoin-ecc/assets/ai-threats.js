/* Chapter 08 widgets: d vs x(dG) scatter, address-poisoning quiz */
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
  const htmlEl = (tag, text = '', cls = '') => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  /* ---------- scatter ---------- */
  function setupScatter() {
    const svg = byId('ai-scatter');
    const card = byId('ai-scatter-card');
    if (!svg || !card) return;
    const tip = byId('ai-scatter-tip');
    const readout = byId('ai-scatter-read');
    const modeButtons = [byId('ai-mode-curve'), byId('ai-mode-linear')];
    const W = 640;
    const M = { l: 44, r: 16, t: 24, b: 40 };
    const plotBottom = 280 - M.b;
    const xOf = (d) => M.l + (d / ORDER) * (W - M.l - M.r);
    const yOf = (v) => plotBottom - (v / 96) * (plotBottom - M.t);
    const series = {
      curve: multiples.slice(1).map((pt) => pt[0]),
      linear: Array.from({ length: ORDER - 1 }, (_, i) => (5 * (i + 1)) % P),
    };
    const axisLabel = { curve: 'แกนตั้ง: พิกัด x ของ d × G', linear: 'แกนตั้ง: 5d mod 97' };
    let mode = 'curve';
    let focusD = null;

    [0, 24, 48, 72, 96].forEach((v) => {
      svg.append(svgEl('line', { class: 'grid', x1: M.l, x2: W - M.r, y1: yOf(v), y2: yOf(v) }));
      const t = svgEl('text', { x: M.l - 8, y: yOf(v) + 4, 'text-anchor': 'end' });
      t.textContent = String(v);
      svg.append(t);
    });
    [1, 20, 39, 59, 78].forEach((d) => {
      const t = svgEl('text', { x: xOf(d), y: plotBottom + 18, 'text-anchor': 'middle' });
      t.textContent = String(d);
      svg.append(t);
    });
    const xTitle = svgEl('text', { x: W - M.r, y: plotBottom + 34, 'text-anchor': 'end', class: 'th' });
    xTitle.textContent = 'แกนนอน: d (Private Key ของเล่น)';
    const yTitle = svgEl('text', { x: M.l, y: 12, class: 'th' });
    svg.append(xTitle, yTitle);

    const crosshair = svgEl('line', { y1: M.t, y2: plotBottom, visibility: 'hidden' }, 'stroke:var(--muted);stroke-width:1');
    svg.append(crosshair);
    const motion = reducedMotion ? '' : 'transition:cy .35s ease;';
    const dots = series.curve.map((v, i) => {
      const c = svgEl('circle', { cx: xOf(i + 1), cy: yOf(v), r: 4 },
        `${motion}fill:var(--viz-mark);stroke:var(--surface);stroke-width:2`);
      svg.append(c);
      return c;
    });
    const focusRing = svgEl('circle', { r: 7, visibility: 'hidden' },
      `${motion}fill:var(--viz-mark);stroke:var(--surface);stroke-width:2.5;pointer-events:none`);
    svg.append(focusRing);
    svg.setAttribute('tabindex', '0');

    const predictHits = (values) => {
      const counts = new Map();
      for (let i = 1; i < values.length; i += 1) {
        const step = mod(values[i] - values[i - 1]);
        counts.set(step, (counts.get(step) || 0) + 1);
      }
      let best = [0, 0];
      counts.forEach((n, step) => { if (n > best[1]) best = [step, n]; });
      return best;
    };

    const renderReadout = () => {
      const [step, hits] = predictHits(series[mode]);
      const total = series[mode].length - 1;
      readout.textContent = '';
      readout.append(htmlEl('strong', `${hits} / ${total}`));
      const note = mode === 'linear'
        ? `ครั้งที่กฎ “บวก ${step} แล้ว mod 97” ทายค่าถัดไปถูก · มีรูปแบบชัด รู้ไม่กี่จุดก็เดาที่เหลือได้`
        : `ครั้งที่กฎ “บวกค่าคงที่” ที่ดีที่สุด (บวก ${step}) ทายค่าถัดไปถูก · แทบไม่ต่างจากเดาสุ่ม`;
      readout.append(htmlEl('span', note));
    };

    const showTip = (d) => {
      const pt = multiples[d];
      tip.textContent = '';
      tip.append(htmlEl('b', `d = ${d}`));
      tip.append(htmlEl('span', `${d} × G = (${pt[0]}, ${pt[1]})`));
      tip.append(document.createElement('br'));
      tip.append(htmlEl('span', `5 × ${d} mod 97 = ${(5 * d) % P}`));
      const box = svg.getBoundingClientRect();
      const cardBox = card.getBoundingClientRect();
      const scale = box.width / W;
      const px = box.left - cardBox.left + xOf(d) * scale;
      const py = box.top - cardBox.top + yOf(series[mode][d - 1]) * scale;
      tip.classList.add('show');
      const tw = tip.offsetWidth;
      const left = px + 14 + tw > cardBox.width - 8 ? px - 14 - tw : px + 14;
      tip.style.left = `${Math.max(8, left)}px`;
      tip.style.top = `${Math.max(8, py - tip.offsetHeight - 10)}px`;
    };

    const setFocus = (d) => {
      focusD = d;
      if (d === null) {
        crosshair.setAttribute('visibility', 'hidden');
        focusRing.setAttribute('visibility', 'hidden');
        tip.classList.remove('show');
        return;
      }
      const cx = xOf(d);
      crosshair.setAttribute('x1', cx);
      crosshair.setAttribute('x2', cx);
      crosshair.setAttribute('visibility', 'visible');
      focusRing.setAttribute('cx', cx);
      focusRing.setAttribute('cy', yOf(series[mode][d - 1]));
      focusRing.setAttribute('visibility', 'visible');
      showTip(d);
    };

    const render = () => {
      dots.forEach((dot, i) => dot.setAttribute('cy', yOf(series[mode][i])));
      yTitle.textContent = axisLabel[mode];
      modeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      renderReadout();
      if (focusD !== null) setFocus(focusD);
    };

    modeButtons[0].dataset.mode = 'curve';
    modeButtons[1].dataset.mode = 'linear';
    modeButtons.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; render(); }));

    const dFromPointer = (event) => {
      const box = svg.getBoundingClientRect();
      const sx = ((event.clientX - box.left) / box.width) * W;
      const d = Math.round(((sx - M.l) / (W - M.l - M.r)) * ORDER);
      return Math.min(ORDER - 1, Math.max(1, d));
    };
    svg.addEventListener('pointermove', (e) => setFocus(dFromPointer(e)));
    svg.addEventListener('pointerdown', (e) => setFocus(dFromPointer(e)));
    svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') setFocus(null); });
    svg.addEventListener('focus', () => { if (focusD === null) setFocus(13); });
    svg.addEventListener('blur', () => setFocus(null));
    svg.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      setFocus(Math.min(ORDER - 1, Math.max(1, (focusD || 13) + step)));
    });

    const rows = byId('ai-scatter-rows');
    if (rows) {
      const frag = document.createDocumentFragment();
      multiples.slice(1).forEach((pt, i) => {
        const d = i + 1;
        const tr = document.createElement('tr');
        [String(d), `(${pt[0]}, ${pt[1]})`, String((5 * d) % P)].forEach((v) => tr.append(htmlEl('td', v, 'num')));
        frag.append(tr);
      });
      rows.append(frag);
    }
    render();
  }

  /* ---------- address-poisoning quiz ---------- */
  function setupPoisonQuiz() {
    const target = byId('poison-target');
    const opts = byId('poison-opts');
    const msg = byId('poison-msg');
    const next = byId('poison-next');
    if (!target || !opts || !msg || !next) return;
    const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
    const PREFIX = 'bc1q';
    const HEAD = 4;
    const TAIL = 4;
    const LENGTH = 42;
    const randomChars = (n) => Array.from({ length: n }, () => CHARSET[Math.floor(Math.random() * CHARSET.length)]).join('');
    const shuffle = (list) => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    let real = '';
    let answered = false;

    const markedAddress = (addr) => {
      const frag = document.createDocumentFragment();
      let run = '';
      let runMarked = false;
      const flush = () => {
        if (!run) return;
        frag.append(runMarked ? htmlEl('mark', run) : document.createTextNode(run));
        run = '';
      };
      [...addr].forEach((ch, i) => {
        const differs = ch !== real[i];
        if (differs !== runMarked) { flush(); runMarked = differs; }
        run += ch;
      });
      flush();
      return frag;
    };

    const reveal = (picked) => {
      answered = true;
      [...opts.children].forEach((btn) => {
        btn.setAttribute('aria-disabled', 'true');
        const addr = btn.dataset.addr;
        if (addr === real) btn.dataset.state = 'right';
        else {
          if (btn === picked) btn.dataset.state = 'wrong';
          btn.textContent = '';
          btn.append(markedAddress(addr));
        }
      });
      const head = PREFIX.length + HEAD;
      msg.textContent = picked.dataset.addr === real
        ? `ถูกต้อง ทั้ง 4 รายการขึ้นต้นด้วย “${real.slice(0, head)}” และลงท้ายด้วย “${real.slice(-TAIL)}” เหมือนกันหมด ต่างกันแค่ตรงกลาง (ส่วนที่ไฮไลต์ในอันปลอม) คนร้ายใช้คอมพิวเตอร์สุ่ม address จนได้หัวท้ายตรงกับของจริง`
        : 'อันนี้เป็น address ปลอม ตัวอักษรที่ไฮไลต์คือส่วนที่ไม่ตรงกับของเพื่อน ถ้าโอนไป เงินจะเข้ากระเป๋าคนร้ายทันทีและเรียกคืนไม่ได้ ตรวจทั้งเส้นทุกครั้ง หรืออ่านบนจอ hardware wallet';
    };

    const newRound = () => {
      answered = false;
      const head = PREFIX + randomChars(HEAD);
      const tail = randomChars(TAIL);
      const middle = LENGTH - head.length - TAIL;
      const set = new Set();
      while (set.size < 4) set.add(head + randomChars(middle) + tail);
      const all = [...set];
      real = all[0];
      target.textContent = '';
      target.append(htmlEl('span', 'address ของเพื่อน: '), document.createTextNode(real));
      opts.textContent = '';
      shuffle(all).forEach((addr) => {
        const btn = htmlEl('button', addr, 'quiz-opt');
        btn.type = 'button';
        btn.dataset.addr = addr;
        btn.addEventListener('click', () => { if (!answered) reveal(btn); });
        opts.append(btn);
      });
      msg.textContent = '';
    };

    next.addEventListener('click', newRound);
    newRound();
  }

  setupScatter();
  setupPoisonQuiz();
})();
