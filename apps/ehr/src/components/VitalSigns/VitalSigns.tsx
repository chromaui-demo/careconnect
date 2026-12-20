import clsx from 'clsx';
import type { HTMLAttributes } from 'react';
import './VitalSigns.css';

export interface VitalReading {
  label: string;
  value: string;
  unit?: string;
  status?: 'normal' | 'warning' | 'critical';
  /** Words for an out-of-range value, e.g. "High". Defaults to "Abnormal" or "Critical". */
  flag?: string;
  /** Reference range hint, e.g. "Normal 60–100". */
  range?: string;
}

export interface VitalSignsProps extends HTMLAttributes<HTMLDivElement> {
  readings: VitalReading[];
  recordedAt?: string;
  /** Heading text. */
  title?: string;
}

const DEFAULT_FLAG = { warning: 'Abnormal', critical: 'Critical' } as const;

/** Vitals as a row of soft panels: label, large tabular figure, unit and range; out-of-range panels say so in words. */
export function VitalSigns({ readings, recordedAt, title = 'Vital signs', className, ...props }: VitalSignsProps) {
  return (
    <div className={clsx('cc-vitals', className)} {...props}>
      <div className="cc-vitals__header">
        <h3 className="cc-vitals__title">{title}</h3>
        {recordedAt && (
          <span className="cc-vitals__time">
            Recorded <span className="cc-vitals__time-figure">{recordedAt}</span>
          </span>
        )}
      </div>
      <dl className="cc-vitals__grid">
        {readings.map((r) => {
          const abnormal = r.status === 'warning' || r.status === 'critical';
          return (
            <div key={r.label} className={clsx('cc-vitals__item', r.status && `cc-vitals__item--${r.status}`)}>
              <dt className="cc-vitals__label">{r.label}</dt>
              <dd className="cc-vitals__reading">
                <span className="cc-vitals__value">{r.value}</span>
                {r.unit && <span className="cc-vitals__unit">{r.unit}</span>}
                {abnormal && <span className="cc-vitals__flag">{r.flag ?? DEFAULT_FLAG[r.status as 'warning']}</span>}
                {r.range && <span className="cc-vitals__range">{r.range}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
