/* Glossary filter: hides table rows that don't contain the query. */
(() => {
  'use strict';
  const q = document.getElementById('gl-q'), n = document.getElementById('gl-n');
  if (!q) return;
  const rows = [...document.querySelectorAll('#ftable tbody tr, #gtable tbody tr')];
  const apply = () => {
    const s = q.value.trim().toLowerCase();
    let shown = 0;
    rows.forEach(r => { const hit = !s || r.textContent.toLowerCase().includes(s); r.hidden = !hit; if (hit) shown++; });
    n.textContent = `${shown} of ${rows.length} rows`;
  };
  q.addEventListener('input', apply);
  apply();
})();
