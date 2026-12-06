'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ErrorBar,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { binLabel, binScores, fmt } from '@/lib/cuq';
import { EXPERIENCE_PT } from '@/lib/i18n';
import { SERIES } from '@/lib/ui';
import { ScoreRing } from './ScoreRing';
import { Icon } from './Icon';
import type { StudyResults } from '@/lib/types';

const COLORS = SERIES;
const axis = { stroke: 'var(--muted)', fontSize: 12 };
const tooltipStyle = {
  contentStyle: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 8, color: 'var(--ink)' },
  labelStyle: { color: 'var(--ink)' },
};

export function ResultsView({ results }: { results: StudyResults }) {
  const bots = results.chatbots;
  const totalAssessments = bots.reduce((n, b) => n + b.assessmentCount, 0);

  if (totalAssessments === 0) {
    return (
      <div className="panel empty">
        <span className="done-mark" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
          <Icon name="chart" size={30} />
        </span>
        <h2>Ainda não há respostas</h2>
        <p className="muted">
          Compartilhe o link do estudo ou use “Abrir como participante” para enviar a primeira resposta.
          Os resultados aparecem aqui assim que alguém concluir o questionário.
        </p>
      </div>
    );
  }

  const comparison = bots.map((b) => ({
    name: b.chatbotName,
    mean: b.meanScore ?? 0,
    error:
      b.meanScore !== null && b.confidenceInterval.lower !== null && b.confidenceInterval.upper !== null
        ? [b.meanScore - b.confidenceInterval.lower, b.confidenceInterval.upper - b.meanScore]
        : [0, 0],
  }));

  const binned = bots.map((b) => binScores(b.scoreDistribution));
  const histogram = Array.from({ length: 10 }, (_, i) => {
    const row: Record<string, number | string> = { bin: binLabel(i) };
    bots.forEach((b, j) => (row[b.chatbotName] = binned[j][i]));
    return row;
  });

  const questions = (bots[0]?.questionStatistics ?? []).map((q) => {
    const row: Record<string, number | string | null> = {
      label: `Q${q.questionId} ${q.questionId % 2 ? '(+)' : '(−)'}`,
      question: q.question,
    };
    bots.forEach((b) => {
      row[b.chatbotName] = b.questionStatistics.find((x) => x.questionId === q.questionId)?.meanContribution ?? null;
    });
    return row;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="bot-stats">
        {bots.map((b, i) => (
          <div className="bot-stat" key={b.chatbotId}>
            <ScoreRing value={b.meanScore} size={78} stroke={8} color={COLORS[i]} label={`${b.chatbotName}: CUQ médio ${fmt(b.meanScore)}`} />
            <div className="stack-sm" style={{ gap: 4, minWidth: 0 }}>
              <span className="name">
                <span className="dot" style={{ background: COLORS[i] }} />
                {b.chatbotName}
              </span>
              <span className="small muted num">
                IC {b.confidenceInterval.confidenceLevel}%: {fmt(b.confidenceInterval.lower)} – {fmt(b.confidenceInterval.upper)}
              </span>
              <span className="small muted">
                {b.assessmentCount} avaliaç{b.assessmentCount === 1 ? 'ão' : 'ões'} · mediana {fmt(b.medianScore)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Resumo estatístico</h2>
          <span className="small muted">
            {results.participantCount} participantes · {results.completedParticipantCount} concluíram
          </span>
        </div>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Chatbot</th>
                <th className="num">n</th>
                <th className="num">Média</th>
                <th className="num">Mediana</th>
                <th className="num">Desvio padrão</th>
                <th className="num">IC 95%</th>
              </tr>
            </thead>
            <tbody>
              {bots.map((b, i) => (
                <tr key={b.chatbotId}>
                  <td>
                    <span className="dot" style={{ background: COLORS[i] }} />
                    {b.chatbotName}
                  </td>
                  <td className="num">{b.assessmentCount}</td>
                  <td className="num">{fmt(b.meanScore)}</td>
                  <td className="num">{fmt(b.medianScore)}</td>
                  <td className="num">{fmt(b.sampleStandardDeviation)}</td>
                  <td className="num">
                    {fmt(b.confidenceInterval.lower)} – {fmt(b.confidenceInterval.upper)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">
          Escore CUQ de 0 a 100. Intervalo de confiança t de Student; com menos de 2 respostas ele não é calculado.
        </p>
      </div>

      {bots.length > 1 && (
        <div className="panel">
          <h2>Comparação entre chatbots</h2>
          <p className="small muted">Barras = média; traços = intervalo de confiança de 95%.</p>
          <div className="chart">
            <ResponsiveContainer>
              <BarChart data={comparison} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis dataKey="name" tick={axis} stroke="var(--line)" />
                <YAxis domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} allowDataOverflow tick={axis} stroke="var(--line)" />
                <Tooltip {...tooltipStyle} formatter={(v) => fmt(Number(v))} />
                <Bar dataKey="mean" name="CUQ médio" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {comparison.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                  <ErrorBar dataKey="error" width={10} stroke="var(--ink)" strokeWidth={1.5} isAnimationActive={false} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="panel">
        <h2>Distribuição dos escores</h2>
        <div className="chart">
          <ResponsiveContainer>
            <BarChart data={histogram} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="bin" tick={axis} stroke="var(--line)" />
              <YAxis allowDecimals={false} tick={axis} stroke="var(--line)" />
              <Tooltip {...tooltipStyle} />
              {bots.length > 1 && <Legend />}
              {bots.map((b, i) => (
                <Bar key={b.chatbotId} dataKey={b.chatbotName} fill={COLORS[i]} radius={[3, 3, 0, 0]} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel">
        <h2>Contribuição média por item</h2>
        <p className="small muted">
          De 0 a 4 pontos por item, já com os itens negativos (pares) invertidos: maior é sempre melhor.
          Passe o cursor sobre uma barra para ver o texto do item.
        </p>
        <div className="chart tall">
          <ResponsiveContainer>
            <BarChart data={questions} layout="vertical" margin={{ top: 8, right: 16, bottom: 8, left: 8 }}>
              <CartesianGrid stroke="var(--line)" horizontal={false} />
              <XAxis type="number" domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} tick={axis} stroke="var(--line)" />
              <YAxis type="category" dataKey="label" width={72} tick={axis} stroke="var(--line)" />
              <Tooltip
                {...tooltipStyle}
                labelFormatter={(_, payload) => String(payload?.[0]?.payload?.question ?? '')}
                formatter={(v) => fmt(Number(v), 2)}
              />
              {bots.length > 1 && <Legend />}
              {bots.map((b, i) => (
                <Bar key={b.chatbotId} dataKey={b.chatbotName} fill={COLORS[i]} radius={[0, 3, 3, 0]} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {results.demographics && (
        <div className="grid2">
          <Counts title="Faixa etária" rows={results.demographics.ageGroups} label={(v) => `${v} anos`} />
          <Counts
            title="Experiência com chatbots"
            rows={results.demographics.chatbotExperience}
            label={(v) => EXPERIENCE_PT[v] ?? v}
          />
        </div>
      )}
    </div>
  );
}

function Counts({
  title,
  rows,
  label,
}: {
  title: string;
  rows: { value: string; count: number }[];
  label: (value: string) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="panel">
      <h2>{title}</h2>
      <div>
        {rows.map((r) => (
          <div className="demo-row" key={r.value}>
            <span>{label(r.value)}</span>
            <span className="bar-meter" aria-hidden="true">
              <i style={{ width: `${(r.count / max) * 100}%` }} />
            </span>
            <span className="num" style={{ textAlign: 'right' }}>
              {r.count}
            </span>
          </div>
        ))}
        {rows.length === 0 && <p className="muted small">Sem respostas</p>}
      </div>
    </div>
  );
}
