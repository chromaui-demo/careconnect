import clsx from 'clsx';
import type { CSSProperties } from 'react';
import {
  VITAL_DEFINITIONS,
  bmiFromImperial,
  flagVital,
  vitalDefinition,
  type EncounterVitals,
  type VitalKey,
} from '@careconnect/types';
import { formatDateTime } from './format';

function formatValue(key: VitalKey, value: number) {
  const d = vitalDefinition(key);
  // Temperature keeps its decimal (98.0 °F); weight and height drop a trailing .0.
  return key === 'temperature' ? value.toFixed(d.decimals) : String(Number(value.toFixed(d.decimals)));
}

function flagText(key: VitalKey, value: number): { tone: 'warning' | 'critical'; text: string } | null {
  const flag = flagVital(key, value);
  if (flag === 'normal') return null;
  const d = vitalDefinition(key);
  const low = d.normalLow != null && value < d.normalLow;
  const word = key === 'painScore' ? (flag === 'critical' ? 'Severe' : 'Moderate') : low ? 'Low' : 'High';
  return { tone: flag, text: flag === 'critical' && key !== 'painScore' ? `Critical ${word.toLowerCase()}` : word };
}

/** "Normal 50–100" from a vital's reference range; empty when it has none. */
function rangeText(key: VitalKey): string {
  const d = vitalDefinition(key);
  if (d.normalLow != null && d.normalHigh != null) return `Normal ${d.normalLow}–${d.normalHigh}`;
  if (d.normalLow != null) return `Normal ${d.normalLow} or more`;
  if (d.normalHigh != null) return `Normal ${d.normalHigh} or less`;
  return '';
}

export function hasVitals(vitals?: EncounterVitals | null) {
  return !!vitals && VITAL_DEFINITIONS.some((d) => typeof vitals[d.key] === 'number');
}

export function VitalsRecordedLine({ vitals }: { vitals?: EncounterVitals | null }) {
  if (!vitals?.recordedAt) return null;
  return (
    <p className="cc-enc-muted">
      Last recorded {formatDateTime(vitals.recordedAt)}
      {vitals.recordedByName ? ` by ${vitals.recordedByName}` : ''}
    </p>
  );
}

/** Recorded vitals with human labels, units, and out-of-range flags in words. */
export function VitalsSummary({ vitals, compact }: { vitals: EncounterVitals; compact?: boolean }) {
  const sys = vitals.bloodPressureSystolic;
  const dia = vitals.bloodPressureDiastolic;
  const items: Array<{
    key: string;
    label: string;
    value: string;
    unit: string;
    range?: string;
    flag: ReturnType<typeof flagText>;
  }> = [];
  if (sys != null && dia != null) {
    const fs = flagText('bloodPressureSystolic', sys);
    const fd = flagText('bloodPressureDiastolic', dia);
    const flag = fs?.tone === 'critical' ? fs : fd?.tone === 'critical' ? fd : (fs ?? fd);
    items.push({
      key: 'bp',
      label: 'Blood pressure',
      value: `${sys}/${dia}`,
      unit: 'mmHg',
      range: 'Normal under 140/90',
      flag,
    });
  }
  for (const d of VITAL_DEFINITIONS) {
    if (d.key === 'bloodPressureSystolic' || d.key === 'bloodPressureDiastolic') continue;
    const v = vitals[d.key];
    if (v == null) continue;
    items.push({
      key: d.key,
      label: d.key === 'oxygenSaturation' ? 'SpO2' : d.label,
      value: formatValue(d.key, v),
      unit: d.unit,
      range: rangeText(d.key),
      flag: flagText(d.key, v),
    });
  }
  const bmi = bmiFromImperial(vitals.weight, vitals.height);
  if (bmi != null) items.push({ key: 'bmi', label: 'BMI', value: bmi.toFixed(1), unit: 'kg/m²', flag: null });

  return (
    <dl className={clsx('cc-enc-vitals', compact && 'cc-enc-vitals--compact')}>
      {items.map((item, index) => (
        <div
          key={item.key}
          className={clsx('cc-enc-vitals__item', item.flag && `cc-enc-vitals__item--${item.flag.tone}`)}
          style={{ '--ehr-enter-index': index } as CSSProperties}
        >
          <dt>{item.label}</dt>
          <dd>
            <span className="cc-enc-vitals__value">{item.value}</span>
            <span className="cc-enc-vitals__unit">{item.unit}</span>
            {item.flag && <span className="cc-enc-vitals__flag">{item.flag.text}</span>}
            {item.range && !compact && <span className="cc-enc-vitals__range">{item.range}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
