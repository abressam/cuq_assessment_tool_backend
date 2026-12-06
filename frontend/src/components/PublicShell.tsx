import Link from 'next/link';
import { Logo } from './Logo';

/** Header for pages outside the researcher area (login, register). */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bar">
        <div className="bar-in">
          <Link href="/" className="brand">
            <Logo />
            <span>CUQ Lab</span>
          </Link>
        </div>
      </header>
      <main className="wrap narrow">{children}</main>
    </>
  );
}
