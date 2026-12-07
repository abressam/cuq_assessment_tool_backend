'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Chatbot, Study, StudyDesignType, StudyInput, StudyLanguage } from '@/lib/types';
import { DEFAULT_CONSENT, errorMessage } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { botColor, initials } from '@/lib/ui';
import { Icon } from './Icon';

interface Props {
  initial?: Study;
  /** When participation has started, the backend forbids changing design and chatbots. */
  lockSequence?: boolean;
  submitLabel: string;
  onSubmit: (input: StudyInput) => Promise<void>;
  onCancel?: () => void;
}

export function StudyForm({ initial, lockSequence = false, submitLabel, onSubmit, onCancel }: Props) {
  const { t, lang } = usePrefs();
  // A new study starts in the researcher's interface language.
  const startLanguage: StudyLanguage = initial?.language ?? (lang === 'en' ? 'EN' : 'PT-BR');
  const [catalog, setCatalog] = useState<Chatbot[] | null>(null);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [objective, setObjective] = useState(initial?.objective ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [consentTerm, setConsentTerm] = useState(initial?.consentTerm ?? DEFAULT_CONSENT[startLanguage]);
  const [consentSwapped, setConsentSwapped] = useState(false);
  const [designType, setDesignType] = useState<StudyDesignType>(initial?.designType ?? 'simple');
  const [language, setLanguage] = useState<StudyLanguage>(startLanguage);
  const [selected, setSelected] = useState<number[]>(initial?.chatbots.map((c) => c.id) ?? []);
  const [randomizeItems, setRandomizeItems] = useState(initial?.randomizeItems ?? true);
  const [collectDemographics, setCollectDemographics] = useState(initial?.collectDemographics ?? true);
  const [error, setError] = useState<unknown>(null);
  const [countError, setCountError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.chatbots().then(setCatalog).catch(setError);
  }, []);

  const max = designType === 'simple' ? 1 : 3;
  const min = designType === 'simple' ? 1 : 2;

  function toggle(id: number) {
    if (lockSequence) return;
    setCountError(false);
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

  // The consent text is shown to participants as written. If it is still one of the default
  // templates, switching the study language switches the template too.
  function changeLanguage(next: StudyLanguage) {
    setLanguage(next);
    const current = consentTerm.trim();
    const isTemplate = current === '' || Object.values(DEFAULT_CONSENT).includes(current);
    if (isTemplate && current !== DEFAULT_CONSENT[next]) {
      setConsentTerm(DEFAULT_CONSENT[next]);
      setConsentSwapped(true);
    } else {
      setConsentSwapped(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const wrongCount = selected.length < min || selected.length > max;
    setCountError(wrongCount);
    if (wrongCount) return;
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
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit} style={{ gap: 20 }}>
      <section className="panel">
        <h2>
          <span className="section-num">1</span>{t.form.about}
        </h2>
        <label className="f" htmlFor="title">
          {t.form.title}
          <input id="title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.form.titlePh} />
        </label>
        <label className="f" htmlFor="objective">
          {t.form.objective}
          <input id="objective" type="text" required value={objective} onChange={(e) => setObjective(e.target.value)} placeholder={t.form.objectivePh} />
        </label>
        <label className="f" htmlFor="description">
          {t.form.description}
          <span className="hint">{t.form.descriptionHint}</span>
          <textarea id="description" required value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t.form.descriptionPh} />
        </label>
      </section>

      <section className="panel">
        <h2>
          <span className="section-num">2</span>{t.form.designAndBots}
        </h2>
        <fieldset className="plain choices" aria-label={t.form.designLabel}>
          <label className="choice">
            <input type="radio" name="design" checked={designType === 'simple'} onChange={() => changeDesign('simple')} disabled={lockSequence} />
            <span className="t">{t.design.simple}</span>
            <span className="hint">{t.form.simpleHint}</span>
          </label>
          <label className="choice">
            <input type="radio" name="design" checked={designType === 'comparative'} onChange={() => changeDesign('comparative')} disabled={lockSequence} />
            <span className="t">{t.design.comparative}</span>
            <span className="hint">{t.form.comparativeHint}</span>
          </label>
        </fieldset>
        {lockSequence && (
          <p className="alert info">{t.form.lockedNote}</p>
        )}
        <div className="row between">
          <h3>{t.form.botsHeading}</h3>
          <span className="chip accent">{t.form.selected(selected.length, max)}</span>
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
          <span className="section-num">3</span>{t.form.consentAndData}
        </h2>
        <div className="grid2">
          <label className="f" htmlFor="language">
            {t.form.questionnaireLanguage}
            <span className="hint">{t.form.questionnaireLanguageHint}</span>
            <select id="language" value={language} onChange={(e) => changeLanguage(e.target.value as StudyLanguage)}>
              <option value="PT-BR">{t.form.langPt}</option>
              <option value="EN">{t.form.langEn}</option>
            </select>
          </label>
          <div className="stack-sm" style={{ justifyContent: 'flex-end', gap: 10 }}>
            <label className="check">
              <input type="checkbox" checked={randomizeItems} onChange={(e) => setRandomizeItems(e.target.checked)} />
              {t.form.randomize}
            </label>
            <label className="check">
              <input type="checkbox" checked={collectDemographics} onChange={(e) => setCollectDemographics(e.target.checked)} />
              {t.form.demographics}
            </label>
          </div>
        </div>
        <label className="f" htmlFor="consent">
          {t.form.consent}
          <span className="hint">{t.form.consentHint}</span>
          <textarea
            id="consent"
            required
            lang={language === 'EN' ? 'en' : 'pt-BR'}
            value={consentTerm}
            onChange={(e) => {
              setConsentTerm(e.target.value);
              setConsentSwapped(false);
            }}
          />
        </label>
        {consentSwapped && (
          <p className="small muted" role="status">
            {t.form.consentSwapped}
          </p>
        )}
      </section>

      {(countError || error !== null) && (
        <p className="alert" role="alert">
          {countError ? (designType === 'simple' ? t.form.needOne : t.form.needTwoThree) : errorMessage(error, lang)}
        </p>
      )}
      <div className="sticky-foot">
        <span className="small muted">
          {t.design[designType]} · {t.form.chatbotCount(selected.length)} · {t.studyLanguage[language]}
        </span>
        <span className="spacer" />
        {onCancel && (
          <button className="btn ghost" type="button" onClick={onCancel}>
            {t.common.cancel}
          </button>
        )}
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? t.common.saving : submitLabel}
        </button>
      </div>
    </form>
  );
}
