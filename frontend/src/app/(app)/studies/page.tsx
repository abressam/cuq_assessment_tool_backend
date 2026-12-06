'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmt } from '@/lib/cuq';
import { DESIGN_PT } from '@/lib/i18n';
import { botColor, initials } from '@/lib/ui';
import type { Study, StudyResults } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { ScoreRing } from '@/components/ScoreRing';

function weightedMean(r: StudyResults | undefined): number | null {
  if (!r) return null;
  const n = r.chatbots.reduce((s, c) => s + c.assessmentCount, 0);
  if (!n) return null;
  return r.chatbots.reduce((s, c) => s + (c.meanScore ?? 0) * c.assessmentCount, 0) / n;
}

export default function StudiesPage() {
  const { user } = useAuth();
  const [studies, setStudies] = useState<Study[] | null>(null);
  const [results, setResults] = useState<Record<number, StudyResults>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .studies()
      .then(async (list) => {
        setStudies(list);
        const entries = await Promise.all(
          list.map((s) => api.results(s.id).then((r) => [s.id, r] as const).catch(() => null)),
        );
        setResults(Object.fromEntries(entries.filter((e): e is readonly [number, StudyResults] => e !== null)));
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  const all = Object.values(results);
  const participants = all.reduce((n, r) => n + r.participantCount, 0);
  const assessments = all.reduce((n, r) => n + r.chatbots.reduce((m, c) => m + c.assessmentCount, 0), 0);
  const overall =
    assessments > 0
      ? all.reduce((s, r) => s + r.chatbots.reduce((m, c) => m + (c.meanScore ?? 0) * c.assessmentCount, 0), 0) / assessments
      : null;
  const firstName = user?.name.split(' ')[0] ?? '';

  return (
    <main className="page">
      <div className="page-head">
        <div className="stack-sm">
          <p className="eyebrow">Painel</p>
          <h1>Olá, {firstName}</h1>
          <p className="muted">Seus estudos de usabilidade de chatbots com o CUQ.</p>
        </div>
        <Link className="btn primary" href="/studies/new">
          <Icon name="plus" />
          Novo estudo
        </Link>
      </div>

      {error && <p className="alert">{error}</p>}

      <section className="kpis" aria-label="Resumo">
        <div className="kpi">
          <span className="k"><Icon name="clipboard" size={16} />Estudos</span>
          <span className="v">{studies ? studies.length : '–'}</span>
          <span className="s">criados por você</span>
        </div>
        <div className="kpi">
          <span className="k"><Icon name="users" size={16} />Participantes</span>
          <span className="v">{participants}</span>
          <span className="s">aceitaram o termo</span>
        </div>
        <div className="kpi">
          <span className="k"><Icon name="check" size={16} />Avaliações</span>
          <span className="v">{assessments}</span>
          <span className="s">questionários CUQ enviados</span>
        </div>
        <div className="kpi">
          <span className="k"><Icon name="chart" size={16} />CUQ médio</span>
          <span className="v">{fmt(overall)}</span>
          <span className="s">de 0 a 100, todos os estudos</span>
        </div>
      </section>

      {!studies && !error && (
        <div className="cards">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 220 }} />
          ))}
        </div>
      )}

      {studies && studies.length === 0 && (
        <div className="panel empty">
          <span className="done-mark" style={{ background: 'var(--warm-soft)', color: 'var(--warm)' }}>
            <Icon name="sparkle" size={30} />
          </span>
          <h2>Crie seu primeiro estudo</h2>
          <p className="muted">
            Escolha um ou mais chatbots, escreva a tarefa e o termo de consentimento e compartilhe o link. As respostas do
            CUQ aparecem aqui assim que os participantes terminarem.
          </p>
          <Link className="btn primary" href="/studies/new">
            <Icon name="plus" />
            Criar estudo
          </Link>
        </div>
      )}

      {studies && studies.length > 0 && (
        <section className="stack">
          <h2>Estudos</h2>
          <div className="cards">
            {studies.map((study) => {
              const r = results[study.id];
              const mean = weightedMean(r);
              return (
                <Link key={study.id} href={`/studies/${study.id}`} className="study-card">
                  <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <div className="stack-sm" style={{ minWidth: 0 }}>
                      <div className="chips">
                        <span className="chip warm">{DESIGN_PT[study.designType]}</span>
                        <span className="chip">{study.language}</span>
                      </div>
                      <h2>{study.title}</h2>
                    </div>
                    <ScoreRing value={mean} size={64} />
                  </div>
                  <p className="muted small">{study.objective}</p>
                  <div className="foot">
                    <div className="bots">
                      {study.chatbots.map((c) => (
                        <span key={c.id} className="avatar" style={{ background: botColor(c.id) }} title={c.name}>
                          {initials(c.name)}
                        </span>
                      ))}
                    </div>
                    <span className="small muted" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {study.chatbots.map((c) => c.name).join(' · ')}
                    </span>
                    <span className="spacer" />
                    <span className="chip accent">
                      <Icon name="users" size={13} />
                      {r ? `${r.completedParticipantCount}/${r.participantCount}` : '–'}
                    </span>
                  </div>
                </Link>
              );
            })}
            <Link href="/studies/new" className="new-card">
              <span className="plus">
                <Icon name="plus" size={22} />
              </span>
              Novo estudo
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
