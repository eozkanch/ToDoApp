export type Theme = 'light' | 'dark' | 'system';

const media = () => matchMedia('(prefers-color-scheme: dark)');

export const getTheme = () => (localStorage.getItem('theme') as Theme | null) ?? 'system';

export function applyTheme(theme = getTheme()) {
  const dark = theme === 'dark' || (theme === 'system' && media().matches);
  document.documentElement.classList.toggle('dark', dark);
}

export function setTheme(theme: Theme) {
  localStorage.setItem('theme', theme);
  applyTheme(theme);
}

export function watchSystemTheme() {
  media().addEventListener('change', () => applyTheme());
}
