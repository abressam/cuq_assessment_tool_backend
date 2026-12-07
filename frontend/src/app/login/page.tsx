'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { AuthSplit } from '@/components/AuthSplit';
import { PasswordInput } from '@/components/PasswordInput';
import { Icon } from '@/components/Icon';

function LoginForm() {
  const { login, user, loading } = useAuth();
  const { t, lang } = usePrefs();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace('/studies');
  }, [loading, user, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      router.replace('/studies');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  // Kept as the raw error so the message follows a language switch made after it appeared.
  const errorText =
    error === null
      ? null
      : error instanceof ApiError && error.status === 401
        ? t.auth.wrongCredentials
        : errorMessage(error, lang);

  return (
    <>
      <span className="auth-kicker">
        <i />
        {t.auth.loginKicker}
      </span>
      <div className="stack-sm">
        <h1>
          {t.auth.loginTitle} <em>{t.auth.loginTitleEm}</em>
        </h1>
        <p className="auth-sub">
          {t.auth.noAccount} <Link href="/register">{t.auth.createAccount}</Link>
        </p>
      </div>
      {params.get('registered') && <p className="alert ok">{t.auth.registered}</p>}
      {params.get('expired') && <p className="alert info">{t.auth.expired}</p>}
      {params.get('reset') && <p className="alert ok">{t.auth.resetDone}</p>}
      <form onSubmit={onSubmit} className="panel-glass">
        <label className="f" htmlFor="email">
          {t.auth.email}
          <input id="email" type="email" autoComplete="email" required placeholder={t.auth.emailPlaceholder} value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="f" htmlFor="password">
          <span className="label-row">
            {t.auth.password}
            <Link href="/forgot-password" className="label-link">
              {t.auth.forgot}
            </Link>
          </span>
          <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {errorText && (
          <p className="alert" role="alert">
            {errorText}
          </p>
        )}
        <button className="btn primary lg block" type="submit" disabled={busy}>
          {busy ? t.auth.signingIn : t.auth.signIn}
          {!busy && <Icon name="arrowRight" size={18} />}
        </button>
      </form>
      <div className="auth-trust">
        <span><Icon name="check" size={15} />{t.auth.trustScore}</span>
        <span><Icon name="users" size={15} />{t.auth.trustAnon}</span>
        <span><Icon name="download" size={15} />{t.auth.trustExport}</span>
      </div>
      <p className="small muted">{t.auth.participantsNote}</p>
    </>
  );
}

export default function LoginPage() {
  return (
    <AuthSplit>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthSplit>
  );
}
