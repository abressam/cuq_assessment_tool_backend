'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { AuthSplit } from '@/components/AuthSplit';
import { PasswordInput } from '@/components/PasswordInput';
import { Icon } from '@/components/Icon';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', gender: '', birthDate: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.password !== form.confirm) {
      setError('As senhas não coincidem.');
      return;
    }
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
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthSplit>
      <span className="auth-kicker"><i />Novo pesquisador</span>
      <div className="stack-sm">
        <h1>
          Crie sua <em>conta</em>
        </h1>
        <p className="auth-sub">
          Já tem conta? <Link href="/login">Entrar</Link>
        </p>
      </div>
      <form onSubmit={onSubmit} className="panel-glass">
        <label className="f" htmlFor="name">
          Nome completo
          <input id="name" type="text" autoComplete="name" required value={form.name} onChange={set('name')} />
        </label>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          <label className="f" htmlFor="gender">
            Gênero
            <select id="gender" required value={form.gender} onChange={set('gender')}>
              <option value="">Selecione</option>
              <option value="female">Feminino</option>
              <option value="male">Masculino</option>
              <option value="non-binary">Não binário</option>
              <option value="prefer-not-to-say">Prefiro não informar</option>
            </select>
          </label>
          <label className="f" htmlFor="birthDate">
            Data de nascimento
            <input id="birthDate" type="date" required value={form.birthDate} onChange={set('birthDate')} />
          </label>
        </div>
        <label className="f" htmlFor="email">
          E-mail
          <input id="email" type="email" autoComplete="email" required placeholder="voce@universidade.br" value={form.email} onChange={set('email')} />
        </label>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
          <label className="f" htmlFor="password">
            Senha
            <PasswordInput id="password" autoComplete="new-password" required minLength={6} value={form.password} onChange={set('password')} />
          </label>
          <label className="f" htmlFor="confirm">
            Confirmar senha
            <PasswordInput id="confirm" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} />
          </label>
        </div>
        <p className="hint">É preciso ter 18 anos ou mais para criar uma conta de pesquisador.</p>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn primary lg block" type="submit" disabled={busy}>
          {busy ? 'Criando…' : 'Criar conta'}
          {!busy && <Icon name="arrowRight" size={18} />}
        </button>
      </form>
      <div className="auth-trust">
        <span><Icon name="chart" size={15} />Gráficos e intervalos de confiança</span>
        <span><Icon name="globe" size={15} />Português e inglês</span>
        <span><Icon name="link" size={15} />Link de convite único</span>
      </div>
    </AuthSplit>
  );
}
