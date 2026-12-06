'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { initials } from '@/lib/ui';
import { Logo } from '@/components/Logo';
import { Icon, type IconName } from '@/components/Icon';

/** Researcher area: left sidebar on desktop, top bar on small screens. Requires a signed-in user. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  if (loading || !user) return <div className="center-screen">Carregando…</div>;

  const items: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
    { href: '/studies', label: 'Meus estudos', icon: 'grid', exact: true },
    { href: '/studies/new', label: 'Novo estudo', icon: 'plus' },
    ...(user.isAdmin ? [{ href: '/admin/chatbots', label: 'Catálogo de chatbots', icon: 'bot' as IconName }] : []),
    { href: '/profile', label: 'Perfil', icon: 'user' },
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
      <aside className="side" aria-label="Navegação principal">
        <Link href="/studies" className="brand">
          <Logo />
          CUQ Lab
        </Link>
        <p className="side-label">Pesquisa</p>
        <nav className="stack-sm" style={{ gap: 2 }}>
          {links}
        </nav>
        <div className="side-user">
          <span className="initials" aria-hidden="true">
            {initials(user.name)}
          </span>
          <span className="who">
            <b>{user.name}</b>
            <span>{user.email}</span>
          </span>
          <button className="btn ghost sm" onClick={logout} aria-label="Sair" title="Sair">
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
          <button className="btn ghost sm" onClick={logout}>
            <Icon name="logout" />
            Sair
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
