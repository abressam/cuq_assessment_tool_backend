'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { useT } from '@/lib/prefs';

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const t = useT();
  useEffect(() => {
    if (!loading) router.replace(user ? '/studies' : '/login');
  }, [user, loading, router]);
  return <div className="center-screen muted">{t.common.loading}</div>;
}
