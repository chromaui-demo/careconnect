import clsx from 'clsx';
import type { HTMLAttributes, ReactNode } from 'react';
import type { CareArea } from '../AreaSign';
import './StatCard.css';

export interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string | number;
  delta?: string;
  deltaTrend?: 'up' | 'down' | 'neutral';
  icon?: ReactNode;
  /**
   * Recent values, oldest first, drawn as a small trend line under the value. Needs at least two
   * points. `true` is accepted for backwards compatibility but draws nothing, because a trend line
   * must come from real data.
   */
  sparkline?: number[] | boolean;
  /** Accessible description of the trend, e.g. "Last 7 days: 12 to 18". Defaults to first and last value. */
  sparklineLabel?: string;
  /** Tints the whole panel with an area of care's subtle hue, or `alert` (coral) for a value that needs attention. */
  area?: CareArea | 'alert';
  /** Lifts the panel on hover. Set when the panel is a click target (e.g. it filters a list below). */
  interactive?: boolean;
}

function Sparkline({ values, label }: { values: number[]; label?: string }) {
  const width = 100;
  const height = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - 2 - ((v - min) / span) * (height - 4);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = `M${points.join(' L')}`;
  const area = `${line} L${width},${height} L0,${height} Z`;
  const description = label ?? `Trend from ${values[0]} to ${values[values.length - 1]}`;
  return (
    <svg
      className="cc-stat-card__sparkline"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={description}
    >
      <path d={area} className="cc-stat-card__sparkline-area" />
      <path d={line} className="cc-stat-card__sparkline-line" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function StatCard({
  label,
  value,
  delta,
  deltaTrend = 'neutral',
  icon,
  sparkline,
  sparklineLabel,
  area,
  interactive,
  className,
  ...props
}: StatCardProps) {
  return (
    <div
      className={clsx(
        'cc-stat-card',
        area && `cc-stat-card--${area}`,
        interactive && 'cc-stat-card--interactive',
        className,
      )}
      {...props}
    >
      <div className="cc-stat-card__header">
        <span className="cc-stat-card__label">{label}</span>
        {icon && <span className="cc-stat-card__icon">{icon}</span>}
      </div>
      {/* Keyed on the value so a change remounts it and the figure slides in again. */}
      <div className="cc-stat-card__value" key={String(value)}>
        {value}
      </div>
      {delta && <div className={clsx('cc-stat-card__delta', `cc-stat-card__delta--${deltaTrend}`)}>{delta}</div>}
      {Array.isArray(sparkline) && sparkline.length > 1 && <Sparkline values={sparkline} label={sparklineLabel} />}
    </div>
  );
}
