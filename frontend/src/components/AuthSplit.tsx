import Link from 'next/link';
import { HeroArt } from './HeroArt';
import { Logo } from './Logo';

/** Split-screen layout for sign-in and sign-up: illustration on the left, form on the right. */
export function AuthSplit({ children }: { children: React.ReactNode }) {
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
        <div className="auth-form">{children}</div>
        <p className="auth-foot">Fundamentos da IHC · PPGIa PUCPR</p>
      </main>
    </div>
  );
}
