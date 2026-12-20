import { useState, type FormEvent } from 'react';
import { api, type Encounter } from '@careconnect/api-client';
import {
  VITAL_DEFINITIONS,
  validateVital,
  validateVitals,
  type EncounterVitalValues,
  type VitalKey,
} from '@careconnect/types';
import { Alert, Button, Input } from '@careconnect/design-system';
import { formatTime } from './format';
import { VitalsRecordedLine, VitalsSummary, hasVitals } from './VitalsSummary';

export interface VitalsSectionProps {
  encounter: Encounter;
  locked: boolean;
  onRecorded: (encounter: Encounter) => void;
}

type Draft = Partial<Record<VitalKey, string>>;

function parse(raw: string | undefined): number | undefined {
  if (raw == null || raw.trim() === '') return undefined;
  const n = Number(raw.trim());
  return Number.isFinite(n) ? n : Number.NaN;
}

function toValues(draft: Draft): EncounterVitalValues {
  const values: EncounterVitalValues = {};
  for (const d of VITAL_DEFINITIONS) {
    const v = parse(draft[d.key]);
    if (v !== undefined) values[d.key] = v;
  }
  return values;
}

const FIELD_LABELS: Partial<Record<VitalKey, string>> = {
  bloodPressureSystolic: 'Systolic',
  bloodPressureDiastolic: 'Diastolic',
  oxygenSaturation: 'SpO2',
  painScore: 'Pain (0–10)',
};

/** Vitals entry with plausible-range checks, and the last recorded set. */
export function VitalsSection({ encounter, locked, onRecorded }: VitalsSectionProps) {
  const [draft, setDraft] = useState<Draft>({});
  const [errors, setErrors] = useState<Partial<Record<VitalKey, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [recordedAt, setRecordedAt] = useState<Date | null>(null);

  const setField = (key: VitalKey, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setRecordedAt(null);
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const checkField = (key: VitalKey) => {
    const v = parse(draft[key]);
    if (v === undefined) return;
    const err = validateVital(key, v);
    setErrors((e) => ({ ...e, [key]: err ?? undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const values = toValues(draft);
    if (Object.keys(values).length === 0) {
      setSubmitError('Enter at least one vital sign.');
      return;
    }
    const found = validateVitals(values);
    setErrors(found);
    const firstInvalid = VITAL_DEFINITIONS.find((d) => found[d.key]);
    if (firstInvalid) {
      setSubmitError('Check the highlighted readings.');
      document.getElementById(`enc-vital-${firstInvalid.key}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const updated = await api.recordVitals(encounter.id, values);
      onRecorded(updated);
      setDraft({});
      setRecordedAt(new Date());
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Vitals were not saved.');
    } finally {
      setSubmitting(false);
    }
  };

  const input = (key: VitalKey) => {
    const d = VITAL_DEFINITIONS.find((x) => x.key === key)!;
    const label = `${FIELD_LABELS[key] ?? d.label} (${d.unit === '/10' ? 'score' : d.unit})`;
    return (
      <Input
        key={key}
        id={`enc-vital-${key}`}
        label={key === 'painScore' ? FIELD_LABELS.painScore! : label}
        inputMode={d.decimals > 0 ? 'decimal' : 'numeric'}
        autoComplete="off"
        value={draft[key] ?? ''}
        error={errors[key]}
        onChange={(e) => setField(key, e.target.value)}
        onBlur={() => checkField(key)}
        className="cc-enc-vitals-form__input"
      />
    );
  };

  return (
    <div className="cc-stack">
      {hasVitals(encounter.vitals) ? (
        <div className="cc-stack cc-stack--sm">
          <VitalsSummary vitals={encounter.vitals!} />
          <VitalsRecordedLine vitals={encounter.vitals} />
        </div>
      ) : (
        <p className="cc-enc-muted">No vitals recorded for this visit.</p>
      )}

      {!locked && (
        <form className="cc-enc-subsection" onSubmit={submit} noValidate aria-labelledby="enc-vitals-form-title">
          <h3 id="enc-vitals-form-title" className="cc-enc-subtitle">
            Record vitals
          </h3>
          <p className="cc-enc-muted">
            Leave a reading blank if it was not taken. A new recording replaces the last set.
          </p>
          <fieldset className="cc-enc-vitals-form__bp">
            <legend>Blood pressure</legend>
            {input('bloodPressureSystolic')}
            {input('bloodPressureDiastolic')}
          </fieldset>
          <div className="cc-enc-vitals-form">
            {(
              [
                'heartRate',
                'respiratoryRate',
                'temperature',
                'oxygenSaturation',
                'weight',
                'height',
                'painScore',
              ] as VitalKey[]
            ).map(input)}
          </div>
          {submitError && <Alert variant="error">{submitError}</Alert>}
          <div className="cc-enc-actions">
            <Button type="submit" loading={submitting} disabled={submitting}>
              Record vitals
            </Button>
            {recordedAt && (
              <span role="status" className="cc-enc-success-text">
                Vitals recorded at {formatTime(recordedAt)}.
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
