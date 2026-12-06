'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError, shareTokenOf } from '@/lib/api';
import { DESIGN_PT, LANGUAGE_PT } from '@/lib/i18n';
import type { Study, StudyInput, StudyResults } from '@/lib/types';
import { ResultsView } from '@/components/ResultsView';
import { StudyForm } from '@/components/StudyForm';
import { useToast } from '@/components/Toast';
import { Icon } from '@/components/Icon';
import { ScoreRing } from '@/components/ScoreRing';
import { fmt } from '@/lib/cuq';
import { SERIES } from '@/lib/ui';

type Tab = 'results' | 'export' | 'settings';

export default function StudyPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const toast = useToast();
  const [study, setStudy] = useState<Study | null>(null);
  const [results, setResults] = useState<StudyResults | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('results');
  const [origin, setOrigin] = useState('');

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([api.study(id), api.results(id)]);
      setStudy(s);
      setResults(r);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 404
          ? 'Estudo não encontrado.'
          : err instanceof Error
            ? err.message
            : 'Erro ao carregar o estudo.',
      );
    }
  }, [id]);

  useEffect(() => {
    setOrigin(window.location.origin);
    load();
  }, [load]);

  if (error) {
    return (
      <main className="page">
        <p className="alert">{error}</p>
        <div>
          <Link className="btn" href="/studies">
            <Icon name="arrowLeft" size={16} />
            Meus estudos
          </Link>
        </div>
      </main>
    );
  }
  if (!study || !results)
    return (
      <main className="page">
        <div className="skeleton" style={{ height: 200 }} />
        <div className="skeleton" style={{ height: 120 }} />
      </main>
    );

  const participantLink = `${origin}/s/${shareTokenOf(study)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(participantLink);
      toast('Link copiado');
    } catch {
      toast('Selecione o link e copie manualmente');
    }
  }

  const assessments = results.chatbots.reduce((n, c) => n + c.assessmentCount, 0);
  const overall = assessments
    ? results.chatbots.reduce((s, c) => s + (c.meanScore ?? 0) * c.assessmentCount, 0) / assessments
    : null;

  return (
    <main className="page">
      <Link className="back" href="/studies">
        <Icon name="arrowLeft" size={16} />
        Meus estudos
      </Link>

      <header className="study-hero">
        <div className="stack-sm" style={{ gap: 12 }}>
          <p className="eyebrow">Estudo {DESIGN_PT[study.designType].toLowerCase()}</p>
          <h1>{study.title}</h1>
          <p className="lead">{study.objective}</p>
          <div className="chips">
            <span className="chip">
              <Icon name="globe" size={13} />
              {LANGUAGE_PT[study.language]}
            </span>
            <span className="chip">
              <Icon name="users" size={13} />
              {results.completedParticipantCount} de {results.participantCount} concluíram
            </span>
            {study.chatbots.map((c, i) => (
              <span key={c.id} className="chip">
                <span className="dot" style={{ background: SERIES[i], marginRight: 0, borderRadius: 99 }} />
                {c.name}
              </span>
            ))}
          </div>
        </div>
        <div className="stack-sm" style={{ alignItems: 'center' }}>
          <ScoreRing value={overall} size={104} stroke={9} color="#FFC66B" label={`CUQ médio ${fmt(overall)}`} />
          <span className="small" style={{ color: 'rgba(255,255,255,0.7)' }}>
            CUQ médio
          </span>
        </div>
      </header>

      <section className="panel">
        <div className="panel-head">
          <h3>Link para os participantes</h3>
          <span className="small muted">Qualquer pessoa com o link pode participar, sem login.</span>
        </div>
        <div className="share">
          <Icon name="link" />
          <code>{participantLink}</code>
          <button className="btn sm" onClick={copyLink}>
            <Icon name="copy" size={15} />
            Copiar
          </button>
        </div>
        <div className="row">
          <a className="btn primary" href={participantLink} target="_blank" rel="noopener">
            <Icon name="external" size={16} />
            Abrir como participante
          </a>
          <button className="btn ghost" onClick={load}>
            <Icon name="refresh" size={16} />
            Atualizar resultados
          </button>
        </div>
      </section>

      <div className="tabs" role="tablist">
        {(
          [
            ['results', 'Resultados', 'chart'],
            ['export', 'Exportar', 'download'],
            ['settings', 'Configuração', 'settings'],
          ] as const
        ).map(([key, label, icon]) => (
          <button key={key} className="tab" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
            <Icon name={icon} size={16} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'results' && <ResultsView results={results} />}
      {tab === 'export' && <ExportPanel study={study} />}
      {tab === 'settings' && (
        <Settings
          study={study}
          locked={results.participantCount > 0}
          onSaved={(s) => {
            setStudy(s);
            toast('Estudo atualizado');
            load();
          }}
          onDeleted={() => {
            toast('Estudo excluído');
            router.replace('/studies');
          }}
        />
      )}
    </main>
  );
}

function ExportPanel({ study }: { study: Study }) {
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [preview, setPreview] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    api
      .exportResults(study.id, format)
      .then((blob) => blob.text())
      .then((text) => setPreview(text.length > 4000 ? `${text.slice(0, 4000)}\n…` : text))
      .catch((err: Error) => setError(err.message));
  }, [study.id, format]);

  async function download() {
    try {
      const blob = await api.exportResults(study.id, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `study-${study.id}-results.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao exportar.');
    }
  }

  return (
    <div className="panel">
      <div className="row between">
        <h2>Exportar dados</h2>
        <div className="row">
          <div className="segmented" role="group" aria-label="Formato">
            <button type="button" aria-pressed={format === 'csv'} onClick={() => setFormat('csv')}>
              CSV
            </button>
            <button type="button" aria-pressed={format === 'json'} onClick={() => setFormat('json')}>
              JSON
            </button>
          </div>
          <button className="btn primary" onClick={download}>
            <Icon name="download" size={16} />
            Baixar {format.toUpperCase()}
          </button>
        </div>
      </div>
      <p className="small muted">
        CSV: uma linha por avaliação (participante × chatbot), com códigos pseudônimos. JSON: o relatório agregado e as
        respostas de cada avaliação. Os arquivos não incluem tokens dos participantes nem o termo de consentimento.
      </p>
      {error && <p className="alert">{error}</p>}
      <pre className="out">{preview || 'Carregando prévia…'}</pre>
    </div>
  );
}

function Settings({
  study,
  locked,
  onSaved,
  onDeleted,
}: {
  study: Study;
  locked: boolean;
  onSaved: (study: Study) => void;
  onDeleted: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    try {
      await api.deleteStudy(study.id);
      onDeleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir.');
    }
  }

  return (
    <div className="stack" style={{ gap: 20 }}>
      <StudyForm
        initial={study}
        lockSequence={locked}
        submitLabel="Salvar alterações"
        onSubmit={async (input) => {
          const body: Partial<StudyInput> = { ...input };
          if (locked) {
            delete body.designType;
            delete body.chatbots;
          }
          onSaved(await api.updateStudy(study.id, body));
        }}
      />
      <div className="panel" style={{ borderColor: 'var(--bad-soft)' }}>
        <h2>Excluir estudo</h2>
        <p className="small muted">Remove o estudo e o link dos participantes. Esta ação não pode ser desfeita.</p>
        {error && <p className="alert">{error}</p>}
        <div className="row">
          {!confirming ? (
            <button className="btn danger" onClick={() => setConfirming(true)}>
              Excluir estudo
            </button>
          ) : (
            <>
              <button className="btn danger" onClick={remove}>
                Confirmar exclusão
              </button>
              <button className="btn ghost" onClick={() => setConfirming(false)}>
                Cancelar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
