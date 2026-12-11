import { useThemeStore, type ThemePreference } from '../stores/theme.store';
import { THEME_CANVAS } from './tokens.gen';

const LIGHT_QUERY = '(prefers-color-scheme: light)';

export function resolveTheme(
  preference: ThemePreference,
  systemIsLight: boolean,
): 'dark' | 'light' {
  if (preference === 'system') return systemIsLight ? 'light' : 'dark';
  return preference;
}

/**
 * Keeps <html data-theme> and <meta name="theme-color"> in step with the stored preference.
 * Comp tokens resolve on :root, so the attribute goes on <html> only.
 */
export function startThemeSync(): () => void {
  const mql = window.matchMedia(LIGHT_QUERY);

  const apply = () => {
    const theme = resolveTheme(useThemeStore.getState().preference, mql.matches);
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_CANVAS[theme]);
  };

  apply();
  const unsubscribe = useThemeStore.subscribe(apply);
  mql.addEventListener('change', apply);
  return () => {
    unsubscribe();
    mql.removeEventListener('change', apply);
  };
}
