// Applies the stored theme before the first paint (loaded blocking in <head>) and owns the toolbar's theme switch.
(() => {
  const root = document.documentElement;
  const systemDark = matchMedia('(prefers-color-scheme: dark)');

  try {
    const stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') root.dataset.theme = stored;
  } catch {
    // No storage: follow Windows.
  }

  const shownTheme = () => root.dataset.theme ?? (systemDark.matches ? 'dark' : 'light');

  const showTheme = () => {
    const button = document.getElementById('toggle-theme');
    const dark = shownTheme() === 'dark';
    button.textContent = dark ? '☀' : '☾';
    button.title = dark ? 'Helles Design' : 'Dunkles Design';
    button.setAttribute('aria-pressed', String(dark));
  };

  document.addEventListener('DOMContentLoaded', () => {
    showTheme();
    document.getElementById('toggle-theme').addEventListener('click', () => {
      root.dataset.theme = shownTheme() === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('theme', root.dataset.theme);
      } catch {
        // No storage: the theme holds for this session only.
      }
      showTheme();
    });
    systemDark.addEventListener('change', showTheme);
  });
})();
