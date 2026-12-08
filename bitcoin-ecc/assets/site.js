(() => {
  'use strict';
  const root = document.documentElement;
  const themeButton = document.querySelector('.theme-btn');
  const preference = matchMedia('(prefers-color-scheme:dark)');
  const setIcon = (node,name) => node.querySelector('use').setAttribute('href','#i-'+name);
  function applyTheme(theme) {
    root.dataset.theme = theme;
    const label = theme === 'light' ? 'เปลี่ยนเป็นโหมดมืด' : 'เปลี่ยนเป็นโหมดสว่าง';
    setIcon(themeButton,theme === 'light' ? 'moon' : 'sun');
    themeButton.setAttribute('aria-label',label);
    themeButton.title = label;
    document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#fbfbf9' : '#0f1821';
  }
  applyTheme(root.dataset.theme);
  themeButton.addEventListener('click', () => {
    const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(theme);
    try { localStorage.setItem('bitcoin-lab-theme',theme); } catch {}
  });
  preference.addEventListener('change',event => {
    try { if (localStorage.getItem('bitcoin-lab-theme')) return; } catch {}
    applyTheme(event.matches ? 'dark' : 'light');
  });
  const mobile = document.querySelector('.mobile-nav');
  document.addEventListener('click',event => {
    if (mobile.open && (!mobile.contains(event.target) || event.target.closest('.side-link'))) mobile.open = false;
  });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && mobile.open) {
      mobile.open = false;
      mobile.querySelector('summary').focus();
    }
  });
  if (document.getElementById('seal')) {
  const seal = document.getElementById('seal');
  const amountCaption = document.getElementById('tx-caption');
  let currentAmount = '0.01';
  let signedAmount = null;
  function showSignature() {
    amountCaption.textContent = 'จำนวน '+currentAmount+' BTC · แบบจำลอง';
    const state = signedAmount === null ? 'unsigned' : signedAmount === currentAmount ? 'valid' : 'invalid';
    seal.dataset.state = state;
    seal.textContent = {unsigned:'ยังไม่มีลายเซ็น',valid:'✓ ตรวจลายเซ็นผ่าน',invalid:'× ลายเซ็นเดิมใช้กับยอดนี้ไม่ได้'}[state];
  }
  document.getElementById('sign-tx').addEventListener('click',() => { signedAmount = currentAmount; showSignature(); });
  document.getElementById('edit-tx').addEventListener('click',() => { currentAmount = currentAmount === '0.01' ? '0.02' : '0.01'; showSignature(); });
  }
  for (const panel of document.querySelectorAll('.scene-panel')) {
    const scene = panel.querySelector('[data-scene]');
    const control = panel.querySelector('.motion-btn');
    function sync() {
      const live = scene.dataset.renderMode === 'webgl';
      const paused = scene.dataset.paused === 'true';
      panel.querySelector('[data-format]').textContent = live ? '3D' : 'SVG';
      control.hidden = !live;
      control.setAttribute('aria-label',paused ? 'เล่นภาพเคลื่อนไหว' : 'พักภาพเคลื่อนไหว');
      control.title = control.getAttribute('aria-label');
      setIcon(control,paused ? 'play' : 'pause');
    }
    new MutationObserver(sync).observe(scene,{attributes:true,attributeFilter:['data-render-mode','data-paused']});
    control.addEventListener('click',() => {
      if (scene.dataset.paused === 'true') delete scene.dataset.paused;
      else scene.dataset.paused = 'true';
    });
    sync();
  }
})();
