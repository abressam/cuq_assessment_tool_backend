'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { ApiError, publicApi } from '@/lib/api';
import { errorMessage, langOfStudy, MESSAGES, type Lang } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import type {
  AgeGroup,
  Chatbot,
  ChatbotExperience,
  CuqQuestionnaire,
  PublicStudy,
} from '@/lib/types';
import { Logo } from '@/components/Logo';
import { Icon } from '@/components/Icon';
import { botColor, initials } from '@/lib/ui';

type Step =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown; sessionLost?: boolean }
  | { kind: 'consent' }
  | { kind: 'profile' }
  | { kind: 'intro'; chatbot: Chatbot }
  | { kind: 'items'; chatbot: Chatbot }
  | { kind: 'done' };

/** Participant text in one language, plus the age-group labels. */
function textFor(lang: Lang) {
  return { ...MESSAGES[lang].p, ageLabel: MESSAGES[lang].ageLabel };
}
type T = ReturnType<typeof textFor>;

const tokenKey = (shareToken: string) => `cuq.participant.${shareToken}`;

function readToken(shareToken: string): string | null {
  try {
    return window.sessionStorage.getItem(tokenKey(shareToken));
  } catch {
    return null;
  }
}
function writeToken(shareToken: string, token: string | null) {
  try {
    if (token) window.sessionStorage.setItem(tokenKey(shareToken), token);
    else window.sessionStorage.removeItem(tokenKey(shareToken));
  } catch {
    /* storage unavailable: progress lasts for this page only */
  }
}

export default function ParticipantPage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const [study, setStudy] = useState<PublicStudy | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [order, setOrder] = useState<Chatbot[]>([]);
  const [completed, setCompleted] = useState<number[]>([]);
  const [step, setStep] = useState<Step>({ kind: 'loading' });
  // Everything follows the study's language. Before the study has loaded (or if the link
  // is wrong) the browser's language is used instead.
  const browserLang = usePrefs().lang;
  const lang: Lang = study ? langOfStudy(study.language) : browserLang;
  const t = textFor(lang);

  const resume = useCallback(
    async (participantToken: string) => {
      const progress = await publicApi.progress(shareToken, participantToken);
      setOrder(progress.chatbotOrder);
      setCompleted(progress.completedChatbotIds);
      setStep(
        progress.isComplete || !progress.currentChatbot
          ? { kind: 'done' }
          : { kind: 'intro', chatbot: progress.currentChatbot },
      );
    },
    [shareToken],
  );

  useEffect(() => {
    (async () => {
      let loaded: PublicStudy;
      try {
        loaded = await publicApi.study(shareToken);
        setStudy(loaded);
      } catch (err) {
        setStep({ kind: 'error', error: err });
        return;
      }
      const saved = readToken(shareToken);
      if (saved) {
        try {
          setToken(saved);
          await resume(saved);
          return;
        } catch {
          writeToken(shareToken, null);
          setToken(null);
        }
      }
      setStep({ kind: 'consent' });
    })();
  }, [shareToken, resume]);

  async function start(input: { ageGroup?: AgeGroup; chatbotExperience?: ChatbotExperience }) {
    const session = await publicApi.start(shareToken, input);
    writeToken(shareToken, session.participantToken);
    setToken(session.participantToken);
    setOrder(session.chatbotOrder);
    setCompleted([]);
    setStep({ kind: 'intro', chatbot: session.chatbotOrder[0] });
  }

  function restart() {
    writeToken(shareToken, null);
    setToken(null);
    setStep({ kind: 'consent' });
  }

  // progress rail: consent (+ profile) + one segment per chatbot
  const segments = ['consent', ...(study?.collectDemographics ? ['profile'] : []), ...order.map((c) => `bot-${c.id}`)];
  const currentKey =
    step.kind === 'intro' || step.kind === 'items' ? `bot-${step.chatbot.id}` : step.kind;
  const currentIndex = step.kind === 'done' ? segments.length : segments.indexOf(currentKey);
  const stepLabel =
    step.kind === 'consent'
      ? t.consentStep
      : step.kind === 'profile'
        ? t.profileStep
        : step.kind === 'intro' || step.kind === 'items'
          ? order.length > 1
            ? t.chatbotOf(order.findIndex((c) => c.id === step.chatbot.id) + 1, order.length)
            : step.chatbot.name
          : t.doneStep;

  return (
    <div lang={lang === 'en' ? 'en' : 'pt-BR'}>
      <header className="p-bar">
        <div className="p-bar-in">
          <span className="brand">
            <Logo />
            <span>CUQ Lab</span>
          </span>
          <span className="spacer" />
          <span className="small muted">{t.studyKind}</span>
        </div>
      </header>
      <main className="p-wrap">
        {study && step.kind !== 'error' && step.kind !== 'loading' && (
          <nav className="stack-sm" aria-label={t.progress}>
            <div className="rail" aria-hidden="true">
              {segments.map((key, i) => (
                <span key={key} className={i < currentIndex ? 'done' : i === currentIndex ? 'on' : ''} />
              ))}
            </div>
            <div className="rail-label">
              <span aria-current="step">{stepLabel}</span>
              <span>
                {Math.min(currentIndex, segments.length)}/{segments.length}
              </span>
            </div>
          </nav>
        )}

        {step.kind === 'loading' && <div className="skeleton" style={{ height: 260 }} />}
        {step.kind === 'error' && (
          <div className="panel">
            <p className="alert">
              {step.sessionLost
                ? t.sessionLost
                : step.error instanceof ApiError && step.error.status === 404
                  ? t.notFound
                  : errorMessage(step.error, lang)}
            </p>
            {step.sessionLost && (
              <div>
                <button className="btn" onClick={restart}>
                  {t.restart}
                </button>
              </div>
            )}
          </div>
        )}
        {step.kind === 'consent' && study && (
          <Consent
            study={study}
            t={t}
            lang={lang}
            onAccept={async () => {
              if (study.collectDemographics) setStep({ kind: 'profile' });
              else await start({});
            }}
          />
        )}
        {step.kind === 'profile' && study && <Profile study={study} t={t} lang={lang} onSubmit={start} />}
        {step.kind === 'intro' && study && (
          <Intro
            study={study}
            chatbot={step.chatbot}
            position={order.findIndex((c) => c.id === step.chatbot.id) + 1}
            total={order.length}
            t={t}
            onReady={() => setStep({ kind: 'items', chatbot: step.chatbot })}
          />
        )}
        {step.kind === 'items' && token && (
          <Questionnaire
            shareToken={shareToken}
            token={token}
            chatbot={step.chatbot}
            isLast={completed.length + 1 >= order.length}
            t={t}
            lang={lang}
            onSessionLost={() => setStep({ kind: 'error', error: null, sessionLost: true })}
            onSubmitted={(next) => {
              setCompleted((c) => [...c, step.chatbot.id]);
              setStep(next ? { kind: 'intro', chatbot: next } : { kind: 'done' });
              window.scrollTo(0, 0);
            }}
          />
        )}
        {step.kind === 'done' && (
          <div className="panel empty">
            <span className="done-mark">
              <Icon name="check" size={36} />
            </span>
            <h1>{t.thanks}</h1>
            <p className="muted">{t.thanksBody}</p>
          </div>
        )}
      </main>
    </div>
  );
}

function Consent({
  study,
  t,
  lang,
  onAccept,
}: {
  study: PublicStudy;
  t: T;
  lang: Lang;
  onAccept: () => Promise<void>;
}) {
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
    <section className="p-hero">
      <p className="eyebrow">{t.invitation}</p>
      <h1>{study.title}</h1>
      <p>{study.objective}</p>
    </section>
    <div className="panel">
      <h2>{t.consentTitle}</h2>
      <div className="consent">{study.consentTerm}</div>
      <label className="check">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        {t.consentCheck}
      </label>
      {error && <p className="err" role="alert">{error}</p>}
      <div>
        <button
          className="btn primary lg"
          disabled={busy}
          onClick={async () => {
            if (!agreed) {
              setError(t.consentRequired);
              return;
            }
            setBusy(true);
            setError(null);
            try {
              await onAccept();
            } catch (err) {
              setError(errorMessage(err, lang));
            } finally {
              setBusy(false);
            }
          }}
        >
          {t.continue}
          <Icon name="arrowRight" size={18} />
        </button>
      </div>
    </div>
    </>
  );
}

function Profile({
  study,
  t,
  lang,
  onSubmit,
}: {
  study: PublicStudy;
  t: T;
  lang: Lang;
  onSubmit: (input: { ageGroup: AgeGroup; chatbotExperience: ChatbotExperience }) => Promise<void>;
}) {
  const [age, setAge] = useState('');
  const [exp, setExp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ages = study.demographicOptions?.ageGroups ?? [];
  const exps = study.demographicOptions?.chatbotExperience ?? [];
  return (
    <form
      className="panel"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!age || !exp) {
          setError(t.profileRequired);
          return;
        }
        setBusy(true);
        setError(null);
        try {
          await onSubmit({ ageGroup: age as AgeGroup, chatbotExperience: exp as ChatbotExperience });
        } catch (err) {
          setError(errorMessage(err, lang));
          setBusy(false);
        }
      }}
    >
      <div className="stack-sm">
        <p className="eyebrow">{t.aboutYou}</p>
        <h2>{t.aboutYouHint}</h2>
      </div>
      <label className="f" htmlFor="age">
        {t.ageGroup}
        <select id="age" value={age} onChange={(e) => setAge(e.target.value)}>
          <option value="">{t.select}</option>
          {ages.map((a) => (
            <option key={a} value={a}>
              {t.ageLabel(a)}
            </option>
          ))}
        </select>
      </label>
      <label className="f" htmlFor="exp">
        {t.experience}
        <select id="exp" value={exp} onChange={(e) => setExp(e.target.value)}>
          <option value="">{t.select}</option>
          {exps.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="err" role="alert">{error}</p>}
      <div>
        <button className="btn primary lg" type="submit" disabled={busy}>
          {t.continue}
          <Icon name="arrowRight" size={18} />
        </button>
      </div>
    </form>
  );
}

function Intro({
  study,
  chatbot,
  position,
  total,
  t,
  onReady,
}: {
  study: PublicStudy;
  chatbot: Chatbot;
  position: number;
  total: number;
  t: T;
  onReady: () => void;
}) {
  return (
    <div className="panel">
      <p className="eyebrow">{total > 1 ? t.chatbotOf(position, total) : study.title}</p>
      <div className="bot-intro">
        <span className="avatar" style={{ background: botColor(chatbot.id) }} aria-hidden="true">
          {initials(chatbot.name)}
        </span>
        <div className="stack-sm" style={{ gap: 2, minWidth: 0 }}>
          <h1 style={{ fontSize: '1.6rem' }}>{t.useChatbot(chatbot.name)}</h1>
          <span className="small muted">{chatbot.description}</span>
        </div>
      </div>
      <h3>{t.task}</h3>
      <p style={{ whiteSpace: 'pre-wrap' }}>{study.description}</p>
      <p className="small muted">{t.openInNewTab}</p>
      <div className="row">
        <a className="btn lg" href={chatbot.url} target="_blank" rel="noopener noreferrer">
          <Icon name="external" size={18} />
          {t.openChatbot}
        </a>
        <button className="btn primary lg" onClick={onReady}>
          {t.readyForQuestions}
          <Icon name="arrowRight" size={18} />
        </button>
      </div>
    </div>
  );
}

function Questionnaire({
  shareToken,
  token,
  chatbot,
  isLast,
  t,
  lang,
  onSubmitted,
  onSessionLost,
}: {
  shareToken: string;
  token: string;
  chatbot: Chatbot;
  isLast: boolean;
  t: T;
  lang: Lang;
  onSubmitted: (next: Chatbot | null) => void;
  onSessionLost: () => void;
}) {
  const [questionnaire, setQuestionnaire] = useState<CuqQuestionnaire | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [missing, setMissing] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sessionLost = useRef(onSessionLost);
  sessionLost.current = onSessionLost;

  useEffect(() => {
    setQuestionnaire(null);
    setAnswers({});
    publicApi
      .questionnaire(shareToken, chatbot.id, token)
      .then(setQuestionnaire)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) sessionLost.current();
        else setError(errorMessage(err, lang));
      });
    // lang is read only when an error happens; refetching on a language change is not needed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareToken, chatbot.id, token]);

  if (error && !questionnaire) return <p className="alert">{error}</p>;
  if (!questionnaire) return <p className="muted">{t.loading}</p>;

  const count = Object.keys(answers).length;
  const ends = questionnaire.questions[0]?.options ?? [];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const gaps = questionnaire!.questions.filter((q) => answers[q.id] === undefined).map((q) => q.id);
    setMissing(gaps);
    if (gaps.length) {
      document.getElementById(`q-${gaps[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await publicApi.submit(
        shareToken,
        chatbot.id,
        token,
        Object.entries(answers).map(([questionId, answer]) => ({ questionId: Number(questionId), answer })),
      );
      onSubmitted(result.isComplete ? null : result.nextChatbot);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onSessionLost();
      else setError(errorMessage(err, lang));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="stack-sm">
        <p className="eyebrow">{chatbot.name}</p>
        <h1>{t.howMuchAgree}</h1>
        <p className="muted">{t.rateEach(chatbot.name)}</p>
      </div>
      {questionnaire.questions.map((q, position) => (
        <fieldset key={q.id} id={`q-${q.id}`} className={`item ${answers[q.id] !== undefined ? 'answered' : missing.includes(q.id) ? 'missing' : ''}`}>
          <legend>
            <span className="qn">{position + 1}.</span>
            <span>{q.text}</span>
          </legend>
          <div className="likert">
            {q.options.map((o) => (
              <span key={o.value} style={{ display: 'contents' }}>
                <input
                  type="radio"
                  id={`q${q.id}-${o.value}`}
                  name={`q${q.id}`}
                  value={o.value}
                  checked={answers[q.id] === o.value}
                  onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.value }))}
                />
                <label htmlFor={`q${q.id}-${o.value}`}>
                  <b>{o.value}</b>
                  <span>{o.label}</span>
                </label>
              </span>
            ))}
          </div>
          <div className="ends" aria-hidden="true">
            <span>{ends[0]?.label}</span>
            <span>{ends[ends.length - 1]?.label}</span>
          </div>
        </fieldset>
      ))}
      <div className="sticky-foot">
        <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="progress" aria-hidden="true">
            <i style={{ width: `${(count / 16) * 100}%` }} />
          </div>
          <span className="small muted" aria-live="polite">
            {missing.length > 0 && count < 16 ? t.missing(16 - count) : t.answered(count)}
          </span>
        </div>
        {error && <p className="err" role="alert">{error}</p>}
        <button className="btn primary lg" type="submit" disabled={busy}>
          {busy ? t.sending : isLast ? t.submit : t.submitNext}
        </button>
      </div>
    </form>
  );
}
