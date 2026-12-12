import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAllStores } from '@repzin/lib';
import { startThemeSync } from './apply-theme';
import { useThemeStore } from '../stores/theme.store';

type Listener = () => void;

function mockMatchMedia(initialLight: boolean) {
  let light = initialLight;
  const listeners = new Set<Listener>();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      get matches() {
        return light;
      },
      addEventListener: (_: string, l: Listener) => listeners.add(l),
      removeEventListener: (_: string, l: Listener) => listeners.delete(l),
    })),
  );
  return {
    setLight(v: boolean) {
      light = v;
      listeners.forEach((l) => l());
    },
  };
}

describe('theme sync', () => {
  let stop: () => void = () => {};
  beforeEach(() => {
    document.head.innerHTML = '<meta name="theme-color" content="#000">';
    useThemeStore.setState({ preference: 'dark' });
  });
  afterEach(() => {
    stop();
    delete document.documentElement.dataset.theme;
  });

  it('applies the preference to <html> and the meta tag', () => {
    mockMatchMedia(false);
    stop = startThemeSync();
    expect(document.documentElement.dataset.theme).toBe('dark');
    useThemeStore.getState().setPreference('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
      '#f4f5f2',
    );
  });

  it('follows the system when the preference is system', () => {
    const media = mockMatchMedia(false);
    stop = startThemeSync();
    useThemeStore.getState().setPreference('system');
    expect(document.documentElement.dataset.theme).toBe('dark');
    media.setLight(true);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('persists the preference', () => {
    useThemeStore.getState().setPreference('light');
    expect(localStorage.getItem('repzin.shared.theme.v1')).toContain('light');
  });

  it('is not reset on sign-out', () => {
    useThemeStore.getState().setPreference('light');
    resetAllStores();
    expect(useThemeStore.getState().preference).toBe('light');
  });
});
