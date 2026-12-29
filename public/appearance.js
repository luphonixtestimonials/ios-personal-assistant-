(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';
  try {
    const saved = localStorage.getItem('synvy.appearance');
    if (['light', 'dark'].includes(saved)) preference = saved;
  } catch { /* Storage can be unavailable in private browsing. */ }

  function apply() {
    const dark = preference === 'system' ? system.matches : preference === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#12131c' : '#f5f6fa';
  }
  apply();
  system.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const group = document.querySelector('.appearance');
    if (!group) return;
    group.querySelector('input[value="' + preference + '"]').checked = true;
    group.addEventListener('change', event => {
      preference = event.target.value;
      apply();
      try { localStorage.setItem('synvy.appearance', preference); } catch {}
    });
  });
})();
