'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';

export default function ProfilePage() {
  const { user, reloadUser, logout } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [gender, setGender] = useState(user?.gender ?? '');
  const [birthDate, setBirthDate] = useState(user?.birthDate ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (!user) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.updateMe({ name: name.trim(), gender, birthDate, ...(password ? { password } : {}) });
      await reloadUser();
      setPassword('');
      toast('Perfil atualizado');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount() {
    try {
      await api.deleteMe();
      logout();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir a conta.');
    }
  }

  return (
    <main className="page narrow">
      <div>
        <p className="eyebrow">Conta</p>
        <h1>Perfil</h1>
      </div>
      <form className="panel" onSubmit={save}>
        <p className="small muted">
          E-mail: <b>{user.email}</b> · {user.isAdmin ? 'Administrador' : 'Pesquisador'}
        </p>
        <label className="f" htmlFor="name">
          Nome
          <input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="grid2">
          <label className="f" htmlFor="gender">
            Gênero
            <input id="gender" type="text" required value={gender} onChange={(e) => setGender(e.target.value)} />
          </label>
          <label className="f" htmlFor="birthDate">
            Data de nascimento
            <input id="birthDate" type="date" required value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </label>
        </div>
        <label className="f" htmlFor="password">
          Nova senha <span className="hint">Deixe em branco para manter a atual.</span>
          <input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="err" role="alert">{error}</p>}
        <div>
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
      <div className="panel">
        <h2>Excluir conta</h2>
        <p className="small muted">Remove sua conta. Esta ação não pode ser desfeita.</p>
        <div className="row">
          {!confirming ? (
            <button className="btn danger" onClick={() => setConfirming(true)}>
              Excluir conta
            </button>
          ) : (
            <>
              <button className="btn danger" onClick={removeAccount}>
                Confirmar exclusão
              </button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>
                Cancelar
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
