'use client';

import { usePrefs, type ThemePref } from '@/lib/prefs';
import type { Lang } from '@/lib/i18n';
import { Icon, type IconName } from './Icon';

const THEME_ICON: Record<ThemePref, IconName> = { system: 'monitor', light: 'sun', dark: 'moon' };
const NEXT_THEME: Record<ThemePref, ThemePref> = { system: 'light', light: 'dark', dark: 'system' };

/** Compact PT/EN switch, used in the sidebar, the mobile top bar and the sign-in pages. */
export function LanguageSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = usePrefs();
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t.prefs.language}>
      {(['pt', 'en'] as Lang[]).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} lang={l === 'en' ? 'en' : 'pt-BR'}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/** One button that cycles system → light → dark. */
export function ThemeButton() {
  const { theme, setTheme, t } = usePrefs();
  const label = t.prefs.switchTheme(t.prefs[theme]);
  return (
    <button type="button" className="btn ghost sm icon-btn" onClick={() => setTheme(NEXT_THEME[theme])} aria-label={label} title={label}>
      <Icon name={THEME_ICON[theme]} />
    </button>
  );
}

/** Full controls for the profile page. */
export function PrefsPanel() {
  const { lang, setLang, theme, setTheme, t } = usePrefs();
  return (
    <div className="grid2">
      <div className="f">
        <span id="pref-lang">{t.prefs.language}</span>
        <div className="segmented" role="group" aria-labelledby="pref-lang">
          <button type="button" aria-pressed={lang === 'pt'} onClick={() => setLang('pt')} lang="pt-BR">
            Português
          </button>
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">
            English
          </button>
        </div>
      </div>
      <div className="f">
        <span id="pref-theme">{t.prefs.theme}</span>
        <div className="segmented" role="group" aria-labelledby="pref-theme">
          {(['system', 'light', 'dark'] as ThemePref[]).map((key) => (
            <button key={key} type="button" aria-pressed={theme === key} onClick={() => setTheme(key)}>
              <Icon name={THEME_ICON[key]} size={15} />
              {t.prefs[key]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
