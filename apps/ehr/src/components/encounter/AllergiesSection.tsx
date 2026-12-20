import { useState, type FormEvent } from 'react';
import { api, type Encounter } from '@careconnect/api-client';
import { ALLERGY_SEVERITIES, type AllergyEntry, type AllergySeverity } from '@careconnect/types';
import {
  Alert,
  Button,
  Checkbox,
  Input,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@careconnect/design-system';
import { formatTime } from './format';
import { TrashIcon } from './icons';

export interface AllergiesSectionProps {
  encounter: Encounter;
  locked: boolean;
  onSaved: (encounter: Encounter) => void;
}

const SEVERITY_LABELS: Record<AllergySeverity, string> = {
  mild: 'Mild',
  moderate: 'Moderate',
  severe: 'Severe',
  unknown: 'Unknown',
};

export function severityLabel(severity?: AllergySeverity) {
  return severity ? SEVERITY_LABELS[severity] : 'Unknown';
}

/** Structured allergy list with an explicit "No known drug allergies" option. */
export function AllergiesSection({ encounter, locked, onSaved }: AllergiesSectionProps) {
  const entries: AllergyEntry[] =
    encounter.allergyEntries ?? (encounter.allergies ?? []).map((substance) => ({ substance }));
  const nkda = !!encounter.nkda && entries.length === 0;
  const [substance, setSubstance] = useState('');
  const [reaction, setReaction] = useState('');
  const [severity, setSeverity] = useState<AllergySeverity>('unknown');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const persist = async (patch: { allergyEntries?: AllergyEntry[]; nkda?: boolean }, message: string) => {
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      onSaved(await api.saveChartData(encounter.id, patch as Partial<Encounter>));
      setSavedMessage(`${message} Saved ${formatTime(new Date())}.`);
      return true;
    } catch (e) {
      setError(`Not saved: ${e instanceof Error ? e.message : 'request failed'}. Try again.`);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const name = substance.trim();
    if (!name) {
      setFieldError('Enter the substance the patient is allergic to.');
      return;
    }
    if (entries.some((a) => a.substance.toLowerCase() === name.toLowerCase())) {
      setFieldError(`${name} is already on the list.`);
      return;
    }
    setFieldError(null);
    const next: AllergyEntry[] = [...entries, { substance: name, reaction: reaction.trim() || undefined, severity }];
    if (await persist({ allergyEntries: next, nkda: false }, `${name} added.`)) {
      setSubstance('');
      setReaction('');
      setSeverity('unknown');
    }
  };

  const remove = (entry: AllergyEntry) =>
    persist({ allergyEntries: entries.filter((a) => a !== entry) }, `${entry.substance} removed.`);

  return (
    <div className="cc-stack">
      {entries.length > 0 ? (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Substance</TableHeader>
              <TableHeader>Reaction</TableHeader>
              <TableHeader>Severity</TableHeader>
              {!locked && (
                <TableHeader>
                  <span className="cc-visually-hidden">Actions</span>
                </TableHeader>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {entries.map((a) => (
              <TableRow key={a.substance}>
                <TableCell>
                  <strong>{a.substance}</strong>
                </TableCell>
                <TableCell>{a.reaction || 'Not recorded'}</TableCell>
                <TableCell>{severityLabel(a.severity)}</TableCell>
                {!locked && (
                  <TableCell className="cc-enc-table-action">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<TrashIcon size={14} />}
                      onClick={() => void remove(a)}
                      disabled={saving}
                      aria-label={`Remove ${a.substance}`}
                    >
                      Remove
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p className="cc-enc-muted">
          {nkda
            ? 'No known drug allergies recorded.'
            : 'No allergies recorded yet. Add each allergy or mark no known drug allergies.'}
        </p>
      )}

      {!locked && (
        <>
          <Checkbox
            id="enc-nkda"
            label="No known drug allergies"
            description={
              entries.length > 0 ? 'Remove the listed allergies first.' : 'Confirmed with the patient at this visit.'
            }
            checked={nkda}
            disabled={saving || entries.length > 0}
            onChange={(e) =>
              void persist(
                { nkda: e.target.checked },
                e.target.checked ? 'Marked no known drug allergies.' : 'No known drug allergies cleared.',
              )
            }
          />

          <form className="cc-enc-subsection" onSubmit={add} noValidate aria-labelledby="enc-allergy-form-title">
            <h3 id="enc-allergy-form-title" className="cc-enc-subtitle">
              Add allergy
            </h3>
            <div className="cc-enc-form-row">
              <Input
                id="enc-allergy-substance"
                label="Substance"
                value={substance}
                error={fieldError ?? undefined}
                onChange={(e) => setSubstance(e.target.value)}
                autoComplete="off"
              />
              <Input
                id="enc-allergy-reaction"
                label="Reaction"
                value={reaction}
                onChange={(e) => setReaction(e.target.value)}
                autoComplete="off"
              />
              <Select
                id="enc-allergy-severity"
                label="Severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as AllergySeverity)}
                options={ALLERGY_SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABELS[s] }))}
              />
              <Button type="submit" variant="secondary" loading={saving} disabled={saving}>
                Add allergy
              </Button>
            </div>
          </form>
        </>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {savedMessage && !error && (
        <p role="status" className="cc-enc-success-text">
          {savedMessage}
        </p>
      )}
    </div>
  );
}
