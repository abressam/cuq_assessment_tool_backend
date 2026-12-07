'use client';

import Link from 'next/link';
import { useT } from '@/lib/prefs';
import { LanguageSwitch } from './PrefsControls';
import { HeroArt } from './HeroArt';
import { Logo } from './Logo';

/** Split-screen layout for sign-in and sign-up: illustration on the left, form on the right. */
export function AuthSplit({ children }: { children: React.ReactNode }) {
  const t = useT();
  return (
    <div className="auth">
      <aside className="auth-art">
        <Link href="/" className="auth-brand">
          <Logo size={30} />
          <span>CUQ Lab</span>
        </Link>
        <HeroArt />
      </aside>
      <main className="auth-main">
        <LanguageSwitch className="auth-prefs" />
        <div className="auth-form">{children}</div>
        <p className="auth-foot">{t.auth.footer}</p>
      </main>
    </div>
  );
}
