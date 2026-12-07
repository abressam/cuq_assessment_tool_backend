'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { AuthSplit } from '@/components/AuthSplit';
import { PasswordInput } from '@/components/PasswordInput';
import { Icon } from '@/components/Icon';

function ResetForm() {
  const { t, lang } = usePrefs();
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const differs = password !== confirm;
    setMismatch(differs);
    if (differs) return;
    setBusy(true);
    try {
      await api.resetPassword(token, password);
      router.replace('/login?reset=1');
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  // An expired or used link cannot be fixed on this page: offer a new one.
  const linkDead = error instanceof ApiError && error.message === 'Invalid or expired reset token';

  return (
    <>
      <span className="auth-kicker">
        <i />
        {t.auth.resetKicker}
      </span>
      <div className="stack-sm">
        <h1>
          {t.auth.resetTitle} <em>{t.auth.resetTitleEm}</em>
        </h1>
        <p className="auth-sub">{t.auth.resetSub}</p>
      </div>
      {!token ? (
        <div className="panel-glass">
          <p className="alert" role="alert">
            {t.auth.resetMissing}
          </p>
          <Link className="btn primary lg block" href="/forgot-password">
            {t.auth.requestNew}
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="panel-glass">
          <label className="f" htmlFor="password">
            {t.auth.newPassword}
            <PasswordInput
              id="password"
              autoComplete="new-password"
              required
              minLength={6}
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setMismatch(false);
              }}
            />
          </label>
          <label className="f" htmlFor="confirm">
            {t.auth.confirmPassword}
            <PasswordInput
              id="confirm"
              autoComplete="new-password"
              required
              aria-invalid={mismatch || undefined}
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setMismatch(false);
              }}
            />
          </label>
          {(mismatch || error !== null) && (
            <p className="alert" role="alert">
              {mismatch ? t.auth.passwordsDiffer : errorMessage(error, lang)}
            </p>
          )}
          {linkDead ? (
            <Link className="btn primary lg block" href="/forgot-password">
              {t.auth.requestNew}
            </Link>
          ) : (
            <button className="btn primary lg block" type="submit" disabled={busy}>
              {busy ? t.common.saving : t.auth.savePassword}
              {!busy && <Icon name="arrowRight" size={18} />}
            </button>
          )}
        </form>
      )}
      <p className="auth-sub">
        <Link href="/login">
          <Icon name="arrowLeft" size={15} /> {t.auth.backToLogin}
        </Link>
      </p>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthSplit>
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthSplit>
  );
}
