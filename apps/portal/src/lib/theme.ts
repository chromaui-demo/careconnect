import { useCallback, useEffect, useState } from 'react';

export type ThemeChoice = 'light' | 'dark';
const STORAGE_KEY = 'cc-portal-theme';
const darkQuery = () => window.matchMedia?.('(prefers-color-scheme: dark)');

function storedChoice(): ThemeChoice | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function resolve(choice: ThemeChoice | null): ThemeChoice {
  return choice ?? (darkQuery()?.matches ? 'dark' : 'light');
}

function apply(theme: ThemeChoice) {
  document.documentElement.setAttribute('data-theme', theme);
}

/** Sets data-theme on <html> before the first render, so the page does not flash the wrong theme. */
export function initTheme() {
  apply(resolve(storedChoice()));
}

/**
 * The portal colour theme. Follows the device setting until the patient picks one with the
 * theme button in the sign band; the pick is stored on this device. Same behaviour as the EHR.
 */
export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice | null>(storedChoice);
  const [theme, setTheme] = useState<ThemeChoice>(() => resolve(storedChoice()));

  useEffect(() => {
    const next = resolve(choice);
    setTheme(next);
    apply(next);
    if (choice) return;
    const query = darkQuery();
    if (!query) return;
    const onChange = () => {
      const followed = resolve(null);
      setTheme(followed);
      apply(followed);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [choice]);

  const toggle = useCallback(() => {
    const next: ThemeChoice = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private browsing: the choice still applies for this session.
    }
    setChoice(next);
  }, [theme]);

  return { theme, toggle };
}
