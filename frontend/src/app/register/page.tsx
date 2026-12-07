'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { AuthSplit } from '@/components/AuthSplit';
import { PasswordInput } from '@/components/PasswordInput';
import { Icon } from '@/components/Icon';

const GENDERS = ['female', 'male', 'non-binary', 'prefer-not-to-say'];

export default function RegisterPage() {
  const router = useRouter();
  const { t, lang } = usePrefs();
  const [form, setForm] = useState({ name: '', gender: '', birthDate: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState<unknown>(null);
  const [mismatch, setMismatch] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMismatch(form.password !== form.confirm);
    if (form.password !== form.confirm) return;
    setBusy(true);
    try {
      await api.register({
        name: form.name.trim(),
        gender: form.gender,
        birthDate: form.birthDate,
        email: form.email.trim(),
        password: form.password,
      });
      router.replace('/login?registered=1');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const errorText = mismatch ? t.auth.passwordsDiffer : error !== null ? errorMessage(error, lang) : null;

  return (
    <AuthSplit>
      <span className="auth-kicker">
        <i />
        {t.auth.registerKicker}
      </span>
      <div className="stack-sm">
        <h1>
          {t.auth.registerTitle} <em>{t.auth.registerTitleEm}</em>
        </h1>
        <p className="auth-sub">
          {t.auth.haveAccount} <Link href="/login">{t.auth.signIn}</Link>
        </p>
      </div>
      <form onSubmit={onSubmit} className="panel-glass">
        <label className="f" htmlFor="name">
          {t.auth.fullName}
          <input id="name" type="text" autoComplete="name" required value={form.name} onChange={set('name')} />
        </label>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          <label className="f" htmlFor="gender">
            {t.auth.gender}
            <select id="gender" required value={form.gender} onChange={set('gender')}>
              <option value="">{t.auth.select}</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {t.auth.genders[g]}
                </option>
              ))}
            </select>
          </label>
          <label className="f" htmlFor="birthDate">
            {t.auth.birthDate}
            <input id="birthDate" type="date" required value={form.birthDate} onChange={set('birthDate')} />
          </label>
        </div>
        <label className="f" htmlFor="email">
          {t.auth.email}
          <input id="email" type="email" autoComplete="email" required placeholder={t.auth.emailPlaceholder} value={form.email} onChange={set('email')} />
        </label>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          <label className="f" htmlFor="password">
            {t.auth.password}
            <PasswordInput id="password" autoComplete="new-password" required minLength={6} value={form.password} onChange={set('password')} />
          </label>
          <label className="f" htmlFor="confirm">
            {t.auth.confirmPassword}
            <PasswordInput id="confirm" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} aria-invalid={mismatch || undefined} />
          </label>
        </div>
        <p className="hint">{t.auth.adultHint}</p>
        {errorText && (
          <p className="alert" role="alert">
            {errorText}
          </p>
        )}
        <button className="btn primary lg block" type="submit" disabled={busy}>
          {busy ? t.auth.creating : t.auth.createAccount}
          {!busy && <Icon name="arrowRight" size={18} />}
        </button>
      </form>
      <div className="auth-trust">
        <span><Icon name="chart" size={15} />{t.auth.trustCharts}</span>
        <span><Icon name="globe" size={15} />{t.auth.trustLanguages}</span>
        <span><Icon name="link" size={15} />{t.auth.trustLink}</span>
      </div>
    </AuthSplit>
  );
}
