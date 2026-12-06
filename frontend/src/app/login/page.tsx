'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';
import { AuthSplit } from '@/components/AuthSplit';
import { PasswordInput } from '@/components/PasswordInput';
import { Icon } from '@/components/Icon';

function LoginForm() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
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
      setError(
        err instanceof ApiError && err.status === 401
          ? 'E-mail ou senha incorretos.'
          : err instanceof Error
            ? err.message
            : 'Não foi possível entrar.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span className="auth-kicker"><i />Área do pesquisador</span>
      <div className="stack-sm">
        <h1>
          Bem-vindo <em>de volta</em>
        </h1>
        <p className="auth-sub">
          Ainda não tem conta? <Link href="/register">Criar conta</Link>
        </p>
      </div>
      {params.get('registered') && <p className="alert ok">Conta criada. Entre com seu e-mail e senha.</p>}
      {params.get('expired') && <p className="alert info">Sua sessão expirou. Entre novamente.</p>}
      <form onSubmit={onSubmit} className="panel-glass">
        <label className="f" htmlFor="email">
          E-mail
          <input id="email" type="email" autoComplete="email" required placeholder="voce@universidade.br" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="f" htmlFor="password">
          Senha
          <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="btn primary lg block" type="submit" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
          {!busy && <Icon name="arrowRight" size={18} />}
        </button>
      </form>
      <div className="auth-trust">
        <span><Icon name="check" size={15} />Escore oficial do CUQ</span>
        <span><Icon name="users" size={15} />Participantes anônimos</span>
        <span><Icon name="download" size={15} />Exportação CSV/JSON</span>
      </div>
      <p className="small muted">Participantes não precisam de conta: eles entram pelo link do estudo.</p>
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
