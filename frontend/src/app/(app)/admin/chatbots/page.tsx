'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Chatbot } from '@/lib/types';
import { useToast } from '@/components/Toast';

const EMPTY = { name: '', description: '', url: '' };

/** Chatbot catalog management. The backend only allows administrators to change it. */
export default function ChatbotsAdminPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [chatbots, setChatbots] = useState<Chatbot[] | null>(null);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api.chatbots().then(setChatbots).catch((err: Error) => setError(err.message));
  }, []);
  useEffect(load, [load]);

  if (!user?.isAdmin) {
    return (
      <main className="page narrow">
        <p className="alert">Apenas administradores podem editar o catálogo de chatbots.</p>
      </main>
    );
  }

  function startEdit(c: Chatbot | null) {
    setError(null);
    setEditing(c ? c.id : 'new');
    setForm(c ? { name: c.name, description: c.description, url: c.url } : EMPTY);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (editing === 'new') await api.createChatbot(form);
      else if (typeof editing === 'number') await api.updateChatbot(editing, form);
      toast(editing === 'new' ? 'Chatbot adicionado' : 'Chatbot atualizado');
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    }
  }

  async function remove(id: number) {
    setError(null);
    try {
      await api.deleteChatbot(id);
      toast('Chatbot removido');
      setConfirmDelete(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível remover (ele pode estar em uso por um estudo).');
    }
  }

  const formPanel = (
    <form className="panel" onSubmit={save}>
      <h2>{editing === 'new' ? 'Novo chatbot' : 'Editar chatbot'}</h2>
      <label className="f" htmlFor="cb-name">
        Nome
        <input id="cb-name" type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </label>
      <label className="f" htmlFor="cb-desc">
        Descrição
        <input id="cb-desc" type="text" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      <label className="f" htmlFor="cb-url">
        Link de acesso
        <input id="cb-url" type="url" required placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
      </label>
      <div className="row">
        <button className="btn primary" type="submit">
          Salvar
        </button>
        <button className="btn ghost" type="button" onClick={() => setEditing(null)}>
          Cancelar
        </button>
      </div>
    </form>
  );

  return (
    <main className="page">
      <div className="row between">
        <div>
          <p className="eyebrow">Administração</p>
          <h1>Catálogo de chatbots</h1>
        </div>
        <button className="btn primary" onClick={() => startEdit(null)}>
          Adicionar chatbot
        </button>
      </div>
      <p className="muted">Os pesquisadores escolhem os chatbots dos estudos a partir deste catálogo. A ferramenta guarda só o nome e o link externo.</p>
      {error && <p className="alert">{error}</p>}
      {editing !== null && formPanel}
      <div className="panel">
        {!chatbots && <p className="muted">Carregando…</p>}
        {chatbots && (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Link</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {chatbots.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <b>{c.name}</b>
                      <br />
                      <span className="small muted">{c.description}</span>
                    </td>
                    <td className="mono small">
                      <a href={c.url} target="_blank" rel="noopener noreferrer">
                        {c.url}
                      </a>
                    </td>
                    <td className="num">
                      <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                        <button className="btn sm" onClick={() => startEdit(c)}>
                          Editar
                        </button>
                        {confirmDelete === c.id ? (
                          <button className="btn sm danger" onClick={() => remove(c.id)}>
                            Confirmar
                          </button>
                        ) : (
                          <button className="btn sm ghost" onClick={() => setConfirmDelete(c.id)}>
                            Remover
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
