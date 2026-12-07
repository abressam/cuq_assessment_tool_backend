'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { initials } from '@/lib/ui';
import { Logo } from '@/components/Logo';
import { Icon, type IconName } from '@/components/Icon';
import { LanguageSwitch, ThemeButton } from '@/components/PrefsControls';
import { useT } from '@/lib/prefs';

/** Researcher area: left sidebar on desktop, top bar on small screens. Requires a signed-in user. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const t = useT();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) return <div className="center-screen">{t.common.loading}</div>;

  const items: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
    { href: '/studies', label: t.common.myStudies, icon: 'grid', exact: true },
    { href: '/studies/new', label: t.nav.newStudy, icon: 'plus' },
    ...(user.isAdmin ? [{ href: '/admin/chatbots', label: t.nav.catalog, icon: 'bot' as IconName }] : []),
    { href: '/profile', label: t.nav.profile, icon: 'user' },
  ];
  const isActive = (href: string, exact?: boolean) =>
    exact
      ? pathname === href || (/^\/studies\/\d+/.test(pathname) && href === '/studies')
      : pathname.startsWith(href);

  const links = items.map((item) => (
    <Link key={item.href} href={item.href} className={`side-link ${isActive(item.href, item.exact) ? 'active' : ''}`}>
      <Icon name={item.icon} />
      {item.label}
    </Link>
  ));

  return (
    <div className="shell">
      <aside className="side" aria-label={t.nav.main}>
        <Link href="/studies" className="brand">
          <Logo />
          CUQ Lab
        </Link>
        <p className="side-label">{t.nav.research}</p>
        <nav className="stack-sm" style={{ gap: 2 }}>
          {links}
        </nav>
        <div className="side-prefs">
          <LanguageSwitch />
          <ThemeButton />
        </div>
        <div className="side-user">
          <span className="initials" aria-hidden="true">
            {initials(user.name)}
          </span>
          <span className="who">
            <b>{user.name}</b>
            <span>{user.email}</span>
          </span>
          <button className="btn ghost sm" onClick={logout} aria-label={t.nav.logout} title={t.nav.logout}>
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          <Link href="/studies" className="brand">
            <Logo size={24} />
            CUQ Lab
          </Link>
          {links}
          <span className="spacer" />
          <LanguageSwitch />
          <ThemeButton />
          <button className="btn ghost sm" onClick={logout}>
            <Icon name="logout" />
            {t.nav.logout}
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
