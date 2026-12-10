import { useEffect, useState } from 'react';
import { useSettings, useStore, selectActive } from '@/store/store';
import type { ThemePref } from '@/lib/types';

function systemDark() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

/** Applies theme + accent to <html> and mirrors them to localStorage for flash-free first paint. */
export function useApplyTheme() {
  const { theme, accent } = useSettings();
  const [sys, setSys] = useState(systemDark);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const on = () => setSys(mq.matches);
    mq?.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, []);
  const dark = theme === 'dark' || (theme === 'system' && sys);
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('dark', dark);
    if (accent === 'fern' || accent === 'leaf') delete el.dataset.accent;
    else el.dataset.accent = accent;
    try {
      localStorage.setItem('sprig-theme', theme);
      localStorage.setItem('sprig-accent', accent);
    } catch {
      /* storage unavailable */
    }
  }, [dark, accent, theme]);
  return dark;
}

export function useIsDark() {
  const theme = useSettings().theme;
  return theme === 'dark' || (theme === 'system' && systemDark());
}

export function toggleTheme() {
  const s = useStore.getState();
  const cur = selectActive(s).profile.settings.theme;
  const isDark = cur === 'dark' || (cur === 'system' && systemDark());
  const next: ThemePref = isDark ? 'light' : 'dark';
  s.updateSettings({ theme: next });
}
