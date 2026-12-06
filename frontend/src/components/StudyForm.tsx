'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Chatbot, Study, StudyDesignType, StudyInput, StudyLanguage } from '@/lib/types';
import { DESIGN_PT } from '@/lib/i18n';
import { botColor, initials } from '@/lib/ui';
import { Icon } from './Icon';

const DEFAULT_CONSENT =
  'Você está sendo convidado(a) a participar de um estudo sobre a usabilidade de chatbots. ' +
  'A participação é voluntária e anônima, leva cerca de 15 minutos e você pode desistir a qualquer momento. ' +
  'Os dados serão usados apenas para fins acadêmicos.';

interface Props {
  initial?: Study;
  /** When participation has started, the backend forbids changing design and chatbots. */
  lockSequence?: boolean;
  submitLabel: string;
  onSubmit: (input: StudyInput) => Promise<void>;
  onCancel?: () => void;
}

export function StudyForm({ initial, lockSequence = false, submitLabel, onSubmit, onCancel }: Props) {
  const [catalog, setCatalog] = useState<Chatbot[] | null>(null);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [objective, setObjective] = useState(initial?.objective ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [consentTerm, setConsentTerm] = useState(initial?.consentTerm ?? DEFAULT_CONSENT);
  const [designType, setDesignType] = useState<StudyDesignType>(initial?.designType ?? 'simple');
  const [language, setLanguage] = useState<StudyLanguage>(initial?.language ?? 'PT-BR');
  const [selected, setSelected] = useState<number[]>(initial?.chatbots.map((c) => c.id) ?? []);
  const [randomizeItems, setRandomizeItems] = useState(initial?.randomizeItems ?? true);
  const [collectDemographics, setCollectDemographics] = useState(initial?.collectDemographics ?? true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.chatbots().then(setCatalog).catch((err: Error) => setError(err.message));
  }, []);

  const max = designType === 'simple' ? 1 : 3;
  const min = designType === 'simple' ? 1 : 2;

  function toggle(id: number) {
    if (lockSequence) return;
    setSelected((current) => {
      if (current.includes(id)) return current.filter((x) => x !== id);
      if (designType === 'simple') return [id];
      return current.length >= max ? current : [...current, id];
    });
  }

  function changeDesign(next: StudyDesignType) {
    if (lockSequence) return;
    setDesignType(next);
    if (next === 'simple') setSelected((s) => s.slice(0, 1));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (selected.length < min || selected.length > max) {
      setError(
        designType === 'simple'
          ? 'Um estudo simples precisa de exatamente 1 chatbot.'
          : 'Um estudo comparativo precisa de 2 ou 3 chatbots.',
      );
      return;
    }
    setBusy(true);
    try {
      await onSubmit({
        title: title.trim(),
        objective: objective.trim(),
        description: description.trim(),
        consentTerm: consentTerm.trim(),
        designType,
        language,
        chatbots: selected.map((id) => ({ id })),
        randomizeItems,
        collectDemographics,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o estudo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit} style={{ gap: 20 }}>
      <section className="panel">
        <h2>
          <span className="section-num">1</span>Sobre o estudo
        </h2>
        <label className="f" htmlFor="title">
          Título
          <input id="title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Avaliação do chatbot de atendimento" />
        </label>
        <label className="f" htmlFor="objective">
          Objetivo
          <input id="objective" type="text" required value={objective} onChange={(e) => setObjective(e.target.value)} placeholder="O que você quer descobrir" />
        </label>
        <label className="f" htmlFor="description">
          Descrição e tarefa
          <span className="hint">O participante lê isto antes de usar cada chatbot. Descreva uma tarefa realista, sem dar o caminho.</span>
          <textarea id="description" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Descubra como trancar uma disciplina e quais são os prazos." />
        </label>
      </section>

      <section className="panel">
        <h2>
          <span className="section-num">2</span>Delineamento e chatbots
        </h2>
        <fieldset className="plain choices" aria-label="Delineamento">
          <label className="choice">
            <input type="radio" name="design" checked={designType === 'simple'} onChange={() => changeDesign('simple')} disabled={lockSequence} />
            <span className="t">Simples</span>
            <span className="hint">Um chatbot. Cada participante responde o CUQ uma vez.</span>
          </label>
          <label className="choice">
            <input type="radio" name="design" checked={designType === 'comparative'} onChange={() => changeDesign('comparative')} disabled={lockSequence} />
            <span className="t">Comparativo</span>
            <span className="hint">Dois ou três chatbots, em ordem contrabalançada automaticamente.</span>
          </label>
        </fieldset>
        {lockSequence && (
          <p className="alert info">O estudo já tem participantes: o delineamento e os chatbots não podem mais mudar.</p>
        )}
        <div className="row between">
          <h3>Chatbots avaliados</h3>
          <span className="chip accent">
            {selected.length} de {max} selecionado{max > 1 ? 's' : ''}
          </span>
        </div>
        {!catalog && <div className="skeleton" style={{ height: 120 }} />}
        {catalog && (
          <div className="picker">
            {catalog.map((c) => (
              <label key={c.id} className="pick">
                <input
                  type={designType === 'simple' ? 'radio' : 'checkbox'}
                  name="chatbot"
                  checked={selected.includes(c.id)}
                  onChange={() => toggle(c.id)}
                  disabled={lockSequence || (!selected.includes(c.id) && designType === 'comparative' && selected.length >= max)}
                />
                <span className="avatar" style={{ background: botColor(c.id) }} aria-hidden="true">
                  {initials(c.name)}
                </span>
                <span style={{ minWidth: 0 }}>
                  <span className="name">{c.name}</span>
                  <span className="hint">{c.description}</span>
                </span>
                <span className="tick" aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
              </label>
            ))}
          </div>
        )}
      </section>

      <section className="panel">
        <h2>
          <span className="section-num">3</span>Consentimento e coleta
        </h2>
        <label className="f" htmlFor="consent">
          Termo de consentimento
          <span className="hint">O participante precisa aceitar este texto antes de começar.</span>
          <textarea id="consent" required value={consentTerm} onChange={(e) => setConsentTerm(e.target.value)} />
        </label>
        <div className="grid2">
          <label className="f" htmlFor="language">
            Idioma do questionário
            <select id="language" value={language} onChange={(e) => setLanguage(e.target.value as StudyLanguage)}>
              <option value="PT-BR">Português (Brasil) · tradução não validada</option>
              <option value="EN">English · versão original</option>
            </select>
          </label>
          <div className="stack-sm" style={{ justifyContent: 'flex-end', gap: 10 }}>
            <label className="check">
              <input type="checkbox" checked={randomizeItems} onChange={(e) => setRandomizeItems(e.target.checked)} />
              Apresentar os 16 itens em ordem aleatória
            </label>
            <label className="check">
              <input type="checkbox" checked={collectDemographics} onChange={(e) => setCollectDemographics(e.target.checked)} />
              Coletar faixa etária e experiência com chatbots
            </label>
          </div>
        </div>
      </section>

      {error && <p className="alert" role="alert">{error}</p>}
      <div className="sticky-foot">
        <span className="small muted">
          {DESIGN_PT[designType]} · {selected.length} chatbot{selected.length === 1 ? '' : 's'} · {language}
        </span>
        <span className="spacer" />
        {onCancel && (
          <button className="btn ghost" type="button" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? 'Salvando…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
