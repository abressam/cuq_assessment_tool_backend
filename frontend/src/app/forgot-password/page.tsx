'use client';

import { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { AuthSplit } from '@/components/AuthSplit';
import { Icon } from '@/components/Icon';

export default function ForgotPasswordPage() {
  const { t, lang } = usePrefs();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      // The email is written in the language the page is shown in.
      await api.forgotPassword(email.trim(), lang);
      setSentTo(email.trim());
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthSplit>
      <span className="auth-kicker">
        <i />
        {t.auth.forgotKicker}
      </span>
      {sentTo === null ? (
        <>
          <div className="stack-sm">
            <h1>
              {t.auth.forgotTitle} <em>{t.auth.forgotTitleEm}</em>
            </h1>
            <p className="auth-sub">{t.auth.forgotSub}</p>
          </div>
          <form onSubmit={onSubmit} className="panel-glass">
            <label className="f" htmlFor="email">
              {t.auth.email}
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                autoFocus
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {error !== null && (
              <p className="alert" role="alert">
                {errorMessage(error, lang)}
              </p>
            )}
            <button className="btn primary lg block" type="submit" disabled={busy}>
              {busy ? t.auth.sending : t.auth.sendLink}
              {!busy && <Icon name="arrowRight" size={18} />}
            </button>
          </form>
        </>
      ) : (
        <div className="panel-glass auth-done" role="status">
          <span className="done-icon">
            <Icon name="check" size={24} />
          </span>
          <h2>{t.auth.sentTitle}</h2>
          <p className="auth-sub">{t.auth.sentBody(sentTo)}</p>
          <div>
            <button className="btn ghost" type="button" onClick={() => setSentTo(null)}>
              {t.auth.tryAnother}
            </button>
          </div>
        </div>
      )}
      <p className="auth-sub">
        <Link href="/login">
          <Icon name="arrowLeft" size={15} /> {t.auth.backToLogin}
        </Link>
      </p>
    </AuthSplit>
  );
}
