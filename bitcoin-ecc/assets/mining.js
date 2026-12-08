/* Chapter 11 widgets: browser SHA-256 toy miner, difficulty-retarget simulator */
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
  const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
  const sci = (x) => {
    const e = Math.floor(Math.log10(x));
    const sup = String(e).replace(/[0-9-]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] ?? '⁻');
    return `${(x / 10 ** e).toFixed(1)} × 10${sup}`;
  };

  /* ---------- toy miner ---------- */
  const BATCH = 256;
  const PAINT_MS = 80;
  const HASHES_PER_REAL_BLOCK = 145.09e12 * 2 ** 32;
  const SECONDS_PER_YEAR = 31_557_600;

  function setupMiner() {
    const card = byId('miner-card');
    if (!card) return;
    const zeroButtons = [...card.querySelectorAll('[data-zeros]')];
    const startBtn = byId('miner-start');
    const blockEl = byId('miner-block');
    const hashEl = byId('miner-hash');
    const triesEl = byId('miner-tries');
    const statusEl = byId('miner-status');
    const msgEl = byId('miner-msg');
    const logEl = byId('miner-log');
    const subtle = window.crypto && window.crypto.subtle;
    const encoder = new TextEncoder();
    let zeros = 3;
    let runId = 0;
    let running = false;
    let blockNo = 1;
    let prev = '';

    const randomHex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
    const headerText = (nonce) => `Bitcoin Lab · บล็อกของเล่น #${blockNo} · prev=${prev} · nonce=${nonce}`;
    const toHex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    const meetsTarget = (buf) => {
      const bytes = new Uint8Array(buf);
      const full = Math.floor(zeros / 2);
      for (let i = 0; i < full; i += 1) if (bytes[i] !== 0) return false;
      return zeros % 2 === 0 || bytes[full] < 16;
    };
    const showHash = (hex, found) => {
      hashEl.textContent = '';
      if (!found) { hashEl.textContent = hex; return; }
      hashEl.append(htmlEl('mark', hex.slice(0, zeros)), document.createTextNode(hex.slice(zeros)));
    };
    const idleStatus = () => {
      statusEl.textContent = `ครั้งที่ลองแล้ว · คาดว่าต้องลองเฉลี่ย ${fmtInt(16 ** zeros)} ครั้ง`;
    };
    const newBlock = () => {
      prev = randomHex(4);
      blockEl.textContent = '';
      blockEl.append(htmlEl('span', 'ข้อมูลบล็อก: '), document.createTextNode(headerText('?')));
    };
    const stop = (message) => {
      running = false;
      runId += 1;
      startBtn.textContent = 'เริ่มขุด';
      if (message) msgEl.textContent = message;
    };

    const finish = (nonce, hex, tries, seconds) => {
      const rate = tries / Math.max(seconds, 0.001);
      showHash(hex, true);
      blockEl.textContent = '';
      blockEl.append(htmlEl('span', 'ข้อมูลบล็อก: '), document.createTextNode(headerText(nonce)));
      triesEl.textContent = fmtInt(tries);
      statusEl.textContent = `ครั้ง · คาดเฉลี่ย ${fmtInt(16 ** zeros)} ครั้ง · ${seconds.toFixed(1)} วินาที · ≈ ${fmtInt(rate)} hash/วินาที`;
      const years = HASHES_PER_REAL_BLOCK / rate / SECONDS_PER_YEAR;
      stop(`เจอแล้ว! nonce = ${fmtInt(nonce)} ทำให้ hash ขึ้นต้นด้วย 0 ${zeros} ตัว กดอีกครั้งเพื่อขุดบล็อกถัดไป จำนวนครั้งจะไม่เท่าเดิม · ถ้าใช้ความเร็วนี้ขุดบล็อก Bitcoin จริง (ราว 6.2 × 10²³ ครั้ง) ต้องใช้เวลาราว ${sci(years)} ปี`);
      const li = htmlEl('li', `บล็อก #${blockNo} · 0 × ${zeros}: ${fmtInt(tries)} ครั้ง (คาดเฉลี่ย ${fmtInt(16 ** zeros)})`);
      logEl.prepend(li);
      while (logEl.children.length > 6) logEl.lastChild.remove();
      blockNo += 1;
      prev = hex.slice(0, 8);
    };

    const mine = async () => {
      const id = ++runId;
      running = true;
      startBtn.textContent = 'หยุด';
      msgEl.textContent = '';
      let tries = 0;
      let lastPaint = 0;
      const t0 = performance.now();
      while (running && id === runId) {
        const nonces = Array.from({ length: BATCH }, (_, i) => tries + i);
        const hashes = await Promise.all(nonces.map((n) => subtle.digest('SHA-256', encoder.encode(headerText(n)))));
        if (id !== runId) return;
        const hit = hashes.findIndex(meetsTarget);
        if (hit >= 0) {
          finish(nonces[hit], toHex(hashes[hit]), tries + hit + 1, (performance.now() - t0) / 1000);
          return;
        }
        tries += BATCH;
        const now = performance.now();
        if (now - lastPaint > PAINT_MS) {
          lastPaint = now;
          triesEl.textContent = fmtInt(tries);
          showHash(toHex(hashes[BATCH - 1]), false);
        }
      }
    };

    zeroButtons.forEach((btn) => btn.addEventListener('click', () => {
      zeros = Number(btn.dataset.zeros);
      zeroButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (running) stop('หยุดขุดเพราะเปลี่ยนเป้าหมาย กดเริ่มขุดอีกครั้ง');
      triesEl.textContent = '0';
      idleStatus();
    }));
    startBtn.addEventListener('click', () => {
      if (running) { stop('หยุดแล้ว กดเริ่มขุดเพื่อลองใหม่'); return; }
      triesEl.textContent = '0';
      idleStatus();
      newBlock();
      mine().catch(() => stop('ขุดต่อไม่ได้: เบราว์เซอร์ปฏิเสธการคำนวณ SHA-256'));
    });

    newBlock();
    idleStatus();
    if (!subtle) {
      startBtn.disabled = true;
      msgEl.textContent = 'เบราว์เซอร์นี้ไม่เปิดให้ใช้ SHA-256 (ต้องเปิดผ่าน https) ส่วนอื่นของบทยังอ่านได้ตามปกติ';
    }
  }

  /* ---------- retarget simulator ---------- */
  const PERIOD = 2016;
  const TARGET_MIN = 10;
  const PERIOD_MIN = PERIOD * TARGET_MIN;
  const clampRatio = (x) => Math.min(4, Math.max(0.25, x));

  // r = share of hashrate left after the shock; k = blocks of the current period already mined at 10 min.
  function simulate(r, k) {
    const periods = [];
    const bt0 = TARGET_MIN / r;
    const left = PERIOD - k;
    const raw0 = PERIOD_MIN / (k * TARGET_MIN + left * bt0);
    periods.push({ start: 0, bt: bt0, blocks: left, len: left * bt0, raw: raw0, ratio: clampRatio(raw0) });
    let day = left * bt0;
    let diff = clampRatio(raw0);
    for (let i = 0; i < 6; i += 1) {
      const bt = (TARGET_MIN * diff) / r;
      if (Math.abs(bt - TARGET_MIN) < 0.05) break;
      const len = PERIOD * bt;
      const raw = PERIOD_MIN / len;
      periods.push({ start: day, bt, blocks: PERIOD, len, raw, ratio: clampRatio(raw) });
      day += len;
      diff *= clampRatio(raw);
    }
    return { periods, settleMin: day, settledBt: (TARGET_MIN * diff) / r };
  }

  const days = (min) => min / 1440;
  const fmtDays = (d) => (d < 10 ? d.toFixed(1) : fmtInt(d));
  const fmtMin = (m) => (m < 10 || m % 1 > 0.05 ? m.toFixed(1) : fmtInt(m));
  const fmtChange = (ratio) => {
    const v = (ratio - 1) * 100;
    if (Math.abs(v) < 0.05) return '0%';
    return `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}%`;
  };
  const niceCeil = (v, steps) => steps.find((s) => s >= v) ?? Math.ceil(v / 100) * 100;

  function setupRetarget() {
    const svg = byId('retarget-chart');
    const card = byId('retarget-card');
    if (!svg || !card) return;
    const rInput = byId('retarget-r');
    const kInput = byId('retarget-k');
    const rOut = byId('retarget-r-out');
    const kOut = byId('retarget-k-out');
    const btOut = byId('retarget-bt');
    const text = byId('retarget-text');
    const rows = byId('retarget-rows');
    const tip = byId('retarget-tip');
    const presets = [...card.querySelectorAll('[data-preset]')];
    const W = 640;
    const M = { l: 52, r: 58, t: 26, b: 40 };
    const bottom = 250 - M.b;
    const layer = svgEl('g');
    svg.append(layer);
    let model = null;
    let scale = null;

    const describe = ({ periods, settleMin }) => {
      const first = periods[0];
      const capped = first.raw !== first.ratio;
      const parts = [`หลังเกิดเหตุ บล็อกออกทุก ${fmtMin(first.bt)} นาที อีก ${fmtDays(days(first.len))} วัน (${fmtInt(first.blocks)} บล็อก) จึงครบรอบ`];
      if (Math.abs(first.ratio - 1) < 0.0005) parts.push('ค่าความยากไม่ต้องเปลี่ยน');
      else parts.push(`แล้วค่าความยาก${first.ratio < 1 ? 'ลด' : 'เพิ่ม'} ${fmtChange(first.ratio).replace(/^[+−]/, '')}${capped ? ' (ชนเพดาน 4 เท่า)' : ''}`);
      if (periods.length > 1) parts.push(`ต้องปรับทั้งหมด ${periods.length} ครั้ง กลับสู่ราว 10 นาทีในวันที่ ${fmtDays(days(settleMin))}`);
      return `${parts.join(' ')}`;
    };

    const renderRows = ({ periods }) => {
      rows.textContent = '';
      periods.forEach((p, i) => {
        const tr = document.createElement('tr');
        [String(i + 1), `วันที่ ${fmtDays(days(p.start))}`, `${fmtMin(p.bt)} นาที`, `${fmtDays(days(p.len))} วัน (${fmtInt(p.blocks)} บล็อก)`,
          `${fmtChange(p.ratio)}${p.raw !== p.ratio ? ' (ชนเพดาน)' : ''}`].forEach((v) => tr.append(htmlEl('td', v, 'num')));
        rows.append(tr);
      });
    };

    const renderChart = ({ periods, settleMin, settledBt }) => {
      layer.textContent = '';
      const xMaxDays = niceCeil(days(settleMin) + 14, [42, 56, 84, 120, 180, 240]);
      const peak = Math.max(...periods.map((p) => p.bt), settledBt, TARGET_MIN);
      const yMax = niceCeil(peak * 1.08, [20, 40, 60, 80, 100, 120, 160, 200, 240]);
      const xOf = (min) => M.l + (days(min) / xMaxDays) * (W - M.l - M.r);
      const yOf = (bt) => bottom - (bt / yMax) * (bottom - M.t);
      scale = { xOf, xMaxDays };
      const yStep = yMax / 4;
      for (let i = 0; i <= 4; i += 1) {
        const v = yStep * i;
        layer.append(svgEl('line', { class: 'grid', x1: M.l, x2: W - M.r, y1: yOf(v), y2: yOf(v) }));
        layer.append(svgText(String(Math.round(v)), { x: M.l - 8, y: yOf(v) + 4, 'text-anchor': 'end' }));
      }
      const xStep = [7, 14, 28, 30, 60].find((s) => xMaxDays / s <= 7) ?? 60;
      for (let d = 0; d <= xMaxDays + 0.01; d += xStep) layer.append(svgText(String(d), { x: xOf(d * 1440), y: bottom + 18, 'text-anchor': 'middle' }));
      layer.append(svgText('วันหลังเกิดเหตุ', { x: W - M.r, y: bottom + 36, 'text-anchor': 'end', class: 'th' }));
      layer.append(svgText('นาทีต่อบล็อก', { x: M.l, y: 15, class: 'th' }));
      layer.append(svgEl('line', { x1: M.l, x2: W - M.r, y1: yOf(TARGET_MIN), y2: yOf(TARGET_MIN) }, 'stroke:var(--ink);stroke-opacity:.5;stroke-width:1.2;stroke-dasharray:4 3'));
      layer.append(svgText('เป้า', { x: W - M.r + 8, y: yOf(TARGET_MIN) + 4, class: 'th' }, 'fill:var(--ink)'));
      let d = '';
      periods.forEach((p, i) => {
        d += `${i ? 'L' : 'M'}${xOf(p.start).toFixed(1)} ${yOf(p.bt).toFixed(1)}H${xOf(p.start + p.len).toFixed(1)}`;
      });
      d += `L${xOf(settleMin).toFixed(1)} ${yOf(settledBt).toFixed(1)}H${(W - M.r).toFixed(1)}`;
      layer.append(svgEl('path', { d }, 'fill:none;stroke:var(--viz-mark);stroke-width:2.2;stroke-linejoin:round'));
      periods.forEach((p) => {
        const x = xOf(p.start + p.len);
        const nextBt = p.bt * p.ratio;
        layer.append(svgEl('circle', { cx: x, cy: yOf(nextBt), r: 5 }, 'fill:var(--viz-mark);stroke:var(--surface);stroke-width:2'));
        const label = svgText(fmtChange(p.ratio), { x: x + 8, y: yOf(Math.max(p.bt, nextBt)) - 8 }, 'fill:var(--ink)');
        layer.append(label);
      });
    };

    const render = () => {
      const r = Number(rInput.value) / 100;
      const k = Number(kInput.value);
      rOut.textContent = `${rInput.value}%`;
      kOut.textContent = `${fmtInt(k)} บล็อก`;
      presets.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === rInput.value)));
      model = simulate(r, k);
      btOut.textContent = `${fmtMin(model.periods[0].bt)} นาที`;
      text.textContent = describe(model);
      renderRows(model);
      renderChart(model);
    };

    const showTip = (event) => {
      if (!model || !scale) return;
      const box = svg.getBoundingClientRect();
      const cardBox = card.getBoundingClientRect();
      const sx = ((event.clientX - box.left) / box.width) * W;
      const minute = ((sx - M.l) / (W - M.l - M.r)) * scale.xMaxDays * 1440;
      if (minute < 0) { tip.classList.remove('show'); return; }
      const idx = model.periods.findIndex((p) => minute < p.start + p.len);
      tip.textContent = '';
      if (idx < 0) {
        tip.append(htmlEl('b', `${fmtMin(model.settledBt)} นาที/บล็อก`), htmlEl('span', `ตั้งแต่วันที่ ${fmtDays(days(model.settleMin))} · กลับสู่เป้าแล้ว`));
      } else {
        const p = model.periods[idx];
        tip.append(htmlEl('b', `${fmtMin(p.bt)} นาที/บล็อก`), htmlEl('span', `รอบที่ ${idx + 1} · วันที่ ${fmtDays(days(p.start))}–${fmtDays(days(p.start + p.len))}`));
        tip.append(document.createElement('br'), htmlEl('span', `จบรอบ ค่าความยาก ${fmtChange(p.ratio)}`));
      }
      tip.classList.add('show');
      const px = event.clientX - cardBox.left;
      const py = event.clientY - cardBox.top;
      const tw = tip.offsetWidth;
      tip.style.left = `${Math.max(8, px + 14 + tw > cardBox.width - 8 ? px - 14 - tw : px + 14)}px`;
      tip.style.top = `${Math.max(8, py - tip.offsetHeight - 12)}px`;
    };

    rInput.addEventListener('input', render);
    kInput.addEventListener('input', render);
    presets.forEach((b) => b.addEventListener('click', () => { rInput.value = b.dataset.preset; render(); }));
    svg.addEventListener('pointermove', showTip);
    svg.addEventListener('pointerdown', showTip);
    svg.addEventListener('pointerleave', () => tip.classList.remove('show'));
    render();
  }

  setupMiner();
  setupRetarget();
})();
