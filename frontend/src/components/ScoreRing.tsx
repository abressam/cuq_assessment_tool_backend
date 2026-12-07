'use client';

import { fmt } from '@/lib/cuq';
import { useT } from '@/lib/prefs';

/** Donut showing a CUQ score (0-100). Renders an empty ring with a dash when there is no score. */
export function ScoreRing({
  value,
  size = 64,
  stroke = 7,
  color = 'var(--accent)',
  label,
}: {
  value: number | null;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
}) {
  const t = useT();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = value === null ? 0 : Math.max(0, Math.min(100, value)) / 100;
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label ?? t.score(fmt(value))}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sunk)" strokeWidth={stroke} />
        {value !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c * pct} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <span className="ring-value" style={{ fontSize: size * 0.27 }}>
        {value === null ? '—' : fmt(value, 0)}
      </span>
    </div>
  );
}
