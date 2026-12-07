'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Chatbot } from '@/lib/types';
import { useToast } from '@/components/Toast';
import { errorMessage } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';

const EMPTY = { name: '', description: '', url: '' };

/** Chatbot catalog management. The backend only allows administrators to change it. */
export default function ChatbotsAdminPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { t, lang } = usePrefs();
  const a = t.admin;
  const [chatbots, setChatbots] = useState<Chatbot[] | null>(null);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    api.chatbots().then(setChatbots).catch(setError);
  }, []);
  useEffect(load, [load]);

  if (!user?.isAdmin) {
    return (
      <main className="page narrow">
        <p className="alert">{a.onlyAdmins}</p>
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
      toast(editing === 'new' ? a.added : a.updated);
      setEditing(null);
      load();
    } catch (err) {
      setError(err);
    }
  }

  async function remove(id: number) {
    setError(null);
    try {
      await api.deleteChatbot(id);
      toast(a.removed);
      setConfirmDelete(null);
      load();
    } catch (err) {
      setError(err);
    }
  }

  const formPanel = (
    <form className="panel" onSubmit={save}>
      <h2>{editing === 'new' ? a.newBot : a.editBot}</h2>
      <label className="f" htmlFor="cb-name">
        {a.name}
        <input id="cb-name" type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </label>
      <label className="f" htmlFor="cb-desc">
        {a.description}
        <input id="cb-desc" type="text" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </label>
      <label className="f" htmlFor="cb-url">
        {a.url}
        <input id="cb-url" type="url" required placeholder="https://" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
      </label>
      <div className="row">
        <button className="btn primary" type="submit">
          {t.common.save}
        </button>
        <button className="btn ghost" type="button" onClick={() => setEditing(null)}>
          {t.common.cancel}
        </button>
      </div>
    </form>
  );

  return (
    <main className="page">
      <div className="row between">
        <div>
          <p className="eyebrow">{a.eyebrow}</p>
          <h1>{a.title}</h1>
        </div>
        <button className="btn primary" onClick={() => startEdit(null)}>
          {a.add}
        </button>
      </div>
      <p className="muted">{a.lead}</p>
      {error !== null && <p className="alert">{errorMessage(error, lang)}</p>}
      {editing !== null && formPanel}
      <div className="panel">
        {!chatbots && <p className="muted">{t.common.loading}</p>}
        {chatbots && (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>{a.name}</th>
                  <th>{a.link}</th>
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
                          {t.common.edit}
                        </button>
                        {confirmDelete === c.id ? (
                          <button className="btn sm danger" onClick={() => remove(c.id)}>
                            {t.common.confirm}
                          </button>
                        ) : (
                          <button className="btn sm ghost" onClick={() => setConfirmDelete(c.id)}>
                            {t.common.remove}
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
