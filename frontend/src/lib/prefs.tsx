'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setNumberLocale } from './cuq';
import { MESSAGES, type Lang, type Messages } from './i18n';

// Interface language and colour theme, saved in this browser.

export type ThemePref = 'system' | 'light' | 'dark';

import { LANG_KEY, THEME_KEY } from './prefs-boot';

interface Prefs {
  lang: Lang;
  setLang: (lang: Lang) => void;
  theme: ThemePref;
  setTheme: (theme: ThemePref) => void;
  /** Interface text in the chosen language. */
  t: Messages;
}

const PrefsContext = createContext<Prefs | null>(null);

function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: the choice lasts for this page only */
  }
}

function initialLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    /* ignore */
  }
  return navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

function initialTheme(): ThemePref {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    /* ignore */
  }
  return 'system';
}

function applyTheme(theme: ThemePref) {
  const dark =
    theme === 'dark' || (theme === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  // null until mounted: the saved choice is only readable in the browser, and rendering
  // nothing for that instant avoids showing the wrong language first.
  const [lang, setLangState] = useState<Lang | null>(null);
  const [theme, setThemeState] = useState<ThemePref>('system');

  useEffect(() => {
    setLangState(initialLang());
    setThemeState(initialTheme());
  }, []);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== 'system') return;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const follow = () => applyTheme('system');
    media?.addEventListener('change', follow);
    return () => media?.removeEventListener('change', follow);
  }, [theme]);

  useEffect(() => {
    if (lang) document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    store(LANG_KEY, next);
    setLangState(next);
  }, []);
  const setTheme = useCallback((next: ThemePref) => {
    store(THEME_KEY, next);
    setThemeState(next);
  }, []);

  const value = useMemo(
    () => (lang ? { lang, setLang, theme, setTheme, t: MESSAGES[lang] } : null),
    [lang, setLang, theme, setTheme],
  );

  if (!value) return null;
  setNumberLocale(value.t.locale);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): Prefs {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used inside <PrefsProvider>');
  return ctx;
}

/** Shortcut for the interface text in the chosen language. */
export const useT = () => usePrefs().t;
