'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { useToast } from '@/components/Toast';
import { PasswordInput } from '@/components/PasswordInput';
import { PrefsPanel } from '@/components/PrefsControls';

export default function ProfilePage() {
  const { user, reloadUser, logout } = useAuth();
  const { t, lang } = usePrefs();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [gender, setGender] = useState(user?.gender ?? '');
  const [birthDate, setBirthDate] = useState(user?.birthDate ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [deleteError, setDeleteError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!user) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    // Both password fields must match; leaving both empty keeps the current password.
    const differs = password !== confirm;
    setMismatch(differs);
    if (differs) return;
    setBusy(true);
    try {
      await api.updateMe({ name: name.trim(), gender, birthDate, ...(password ? { password } : {}) });
      await reloadUser();
      toast(password ? t.profile.passwordUpdated : t.profile.updated);
      setPassword('');
      setConfirm('');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount() {
    try {
      await api.deleteMe();
      logout();
    } catch (err) {
      setDeleteError(err);
    }
  }

  return (
    <main className="page narrow">
      <div>
        <p className="eyebrow">{t.profile.eyebrow}</p>
        <h1>{t.profile.title}</h1>
      </div>
      <form className="panel" onSubmit={save}>
        <p className="small muted">
          {t.profile.emailLine}: <b>{user.email}</b> · {user.isAdmin ? t.profile.admin : t.profile.researcher}
        </p>
        <label className="f" htmlFor="name">
          {t.profile.name}
          <input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid2">
          <label className="f" htmlFor="gender">
            {t.profile.gender}
            <select id="gender" required value={gender} onChange={(e) => setGender(e.target.value)}>
              {/* keeps a value typed in before the list existed */}
              {gender && !(gender in t.auth.genders) && <option value={gender}>{gender}</option>}
              {Object.entries(t.auth.genders).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="f" htmlFor="birthDate">
            {t.profile.birthDate}
            <input id="birthDate" type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </label>
        </div>
        <fieldset className="plain stack-sm" style={{ gap: 12 }}>
          <legend className="stack-sm" style={{ gap: 2, marginBottom: 12 }}>
            <b>{t.profile.changePassword}</b>
            <span className="hint">{t.profile.changePasswordHint}</span>
          </legend>
          <div className="grid2">
            <label className="f" htmlFor="password">
              {t.profile.newPassword}
              <PasswordInput id="password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setMismatch(false); }} />
            </label>
            <label className="f" htmlFor="confirm">
              {t.profile.confirmPassword}
              <PasswordInput
                id="confirm"
                autoComplete="new-password"
                value={confirm}
                required={password.length > 0}
                aria-invalid={mismatch || undefined}
                onChange={(e) => { setConfirm(e.target.value); setMismatch(false); }}
              />
            </label>
          </div>
        </fieldset>
        {mismatch && (
          <p className="err" role="alert">
            {t.profile.passwordsDiffer}
          </p>
        )}
        {error !== null && (
          <p className="err" role="alert">
            {errorMessage(error, lang)}
          </p>
        )}
        <div>
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? t.common.saving : t.common.save}
          </button>
        </div>
      </form>
      <div className="panel">
        <div className="panel-head">
          <h2>{t.profile.preferences}</h2>
          <span className="small muted">{t.profile.preferencesHint}</span>
        </div>
        <PrefsPanel />
      </div>
      <div className="panel">
        <h2>{t.profile.deleteTitle}</h2>
        <p className="small muted">{t.profile.deleteBody}</p>
        {deleteError !== null && <p className="err">{errorMessage(deleteError, lang)}</p>}
        <div className="row">
          {!confirming ? (
            <button className="btn danger" onClick={() => setConfirming(true)}>
              {t.profile.deleteButton}
            </button>
          ) : (
            <>
              <button className="btn danger" onClick={removeAccount}>
                {t.common.confirmDelete}
              </button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>
                {t.common.cancel}
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
